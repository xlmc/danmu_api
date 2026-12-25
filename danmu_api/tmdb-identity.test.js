import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTmdbMatchIdentity, filterTmdbMatchCandidates, findSavedTmdbIdentity, resolveTmdbEpisodeMetadata, selectTmdbEpisode, selectVarietyEpisodeByKey, varietyKey } from './utils/tmdb-match-util.js';
import { extractVarietyFragment } from './apis/player-api.js';
import { ugcSupplement } from './utils/bilibili-ugc-util.js';
import { parseAutoMatchMappingRules, collectAutoMatchCandidates } from './utils/auto-match-mapping-util.js';
import { Globals } from './configs/globals.js';
import { handleRequest } from './worker.js';
import { getSourceByKey } from './sources/registry.js';
import { addAnime, setPreferForTitle } from './utils/cache-util.js';
import { refreshRemoteAutoMatchMappingNow } from './utils/auto-match-mapping-url-util.js';
import { Anime } from './models/player-model.js';
import { httpGet } from './utils/http-util.js';

test('Infuse TMDB-only episode searches resolve titles and return usable comment IDs', async () => {
  Globals.init({RATE_LIMIT_MAX_REQUESTS:'0',TOKEN:'87654321',SOURCE_ORDER:'tencent',PLATFORM_ORDER:'tencent',MERGE_SOURCE_PAIRS:'',LOCAL_CACHE_ENABLED:'false',LOCAL_REDIS_URL:'',USE_BANGUMI_DATA:'false',TITLE_MAPPING_TABLE:'',TITLE_MAPPING_TABLE_URL:'',AUTO_MATCH_MAPPING_TABLE:'',AUTO_MATCH_MAPPING_TABLE_URL:'',TMDB_API_KEY:'',BILIBILI_UGC_ENABLED:'false',LOG_LEVEL:'error'});
  Globals.animes=[];Globals.episodeIds=[];Globals.episodeNum=10001;Globals.searchCache=new Map();Globals.lastSelectMap=new Map();Globals.queryCacheInitialized=false;
  const source=getSourceByKey('tencent');
  const saved={search:source.search,handle:source.handleAnimes,comments:source.getComments,fetch:globalThis.fetch};
  const tmdbRequests=[],keywords=[];
  source.search=async title=>{keywords.push(title);return [{title}];};
  source.handleAnimes=async(raw,_title,results,details)=>{
    const anime=fixtureAnime(raw[0].title,2026,991,raw[0].title==='电影原名'?'movie':'tvseries');
    anime.typeDescription=anime.type==='movie'?'电影':'电视剧';
    anime.type=anime.typeDescription;
    addAnime(anime,details);const {links,...dto}=anime;results.push(dto);
  };
  source.getComments=async()=>[{p:'1,1,16777215,test',m:'Infuse弹幕'}];
  globalThis.fetch=async input=>{
    const url=new URL(input);tmdbRequests.push(url.pathname);
    assert.equal(url.searchParams.get('language'),'zh-CN');
    if(url.pathname==='/3/tv/300146')return Response.json({id:300146,name:'嫁金钗'});
    if(url.pathname==='/3/movie/900001')return Response.json({id:900001,original_title:'电影原名'});
    return new Response('{}',{status:404});
  };
  const request=(path,userAgent='Infuse/8.5.5793')=>handleRequest(new Request('http://localhost/87654321/api/v2/'+path,
    {headers:{'User-Agent':userAgent}}),Globals.env,'node','127.0.0.1');
  try{
    const response=await request('search/episodes?tmdbId=300146&tmdbIdType=0&episode=2');
    assert.equal(response.status,200);
    const data=await response.json();
    assert.equal(data.success,true);assert.equal(data.animes.length,1);
    assert.equal('hasMore' in data,false);assert.equal(data.animes[0].type,'电视剧');
    assert.equal(data.animes[0].typeDescription,'电视剧');
    assert.deepEqual(Object.keys(data.animes[0].episodes[0]),['episodeId','episodeTitle','url']);
    assert.equal(data.animes[0].episodes.length,1);assert.match(data.animes[0].episodes[0].episodeTitle,/第2集/);
    assert.deepEqual(keywords,['嫁金钗']);assert.deepEqual(tmdbRequests,['/3/tv/300146']);
    const comments=await(await request('comment/'+data.animes[0].episodes[0].episodeId+'?format=json')).json();
    assert.equal(comments.comments[0].m,'Infuse弹幕');
    const movie=await(await request('search/episodes?tmdbId=900001&tmdbIdType=1&episode=movie')).json();
    assert.equal(movie.animes.length,1);assert.equal(keywords.at(-1),'电影原名');
    assert.equal(movie.animes[0].type,'电影');
    assert.equal(tmdbRequests.at(-1),'/3/movie/900001');
    const unresolved=await request('search/episodes?tmdbId=900002');
    assert.equal(unresolved.status,200);assert.deepEqual((await unresolved.json()).animes,[]);
    assert.deepEqual(tmdbRequests.slice(-2),['/3/tv/900002','/3/movie/900002']);
    const calls=tmdbRequests.length;
    assert.equal((await request('search/episodes?anime='+encodeURIComponent('嫁金钗')+'&tmdbId=900002&episode=2')).status,200);
    assert.equal(tmdbRequests.length,calls,'an explicit title keeps the original search path');
    const legacy=await(await request('search/episodes?anime='+encodeURIComponent('嫁金钗')+'&episode=2','SenPlayer/test')).json();
    assert.equal(legacy.animes[0].type,'电视剧');
    assert.ok(legacy.animes[0].episodes[0].url);
    assert.equal((await request('search/episodes?tmdbId=invalid')).status,400);
  }finally{source.search=saved.search;source.handleAnimes=saved.handle;source.getComments=saved.comments;globalThis.fetch=saved.fetch;}
});

test('TMDB query carries its typed ID and aliases forward without intermediary providers', async () => {
  const calls = [];
  const identity = await resolveTmdbMatchIdentity({title:'Example',season:2,episode:1,year:2025}, {
    search: async (title,type,options) => {calls.push([title,type,options]);return {data:{results:[{id:12,name:'示例',original_name:'Example',first_air_date:'2020-01-01'}]}};},
    details: async (type,id) => {calls.push([type,id]);return {id,name:'示例',original_name:'Example',first_air_date:'2020-01-01',seasons:[{season_number:2,air_date:'2025-01-01'}],alternative_titles:{results:[{title:'別名'}]},original_language:'ja',origin_country:['JP'],genres:[{id:16,name:'动画'}]};}
  });
  assert.equal(identity.key,'tv:12');assert.equal(identity.tmdbId,'12');assert.equal(identity.seasonYear,2025);
  // UGC 适用画像随身份带出：动画(genre 16)、原始语言、出品地区
  assert.equal(identity.isAnimation,true);assert.equal(identity.originalLanguage,'ja');assert.deepEqual(identity.originCountry,['JP']);
  assert.ok(identity.aliases.includes('別名'));assert.deepEqual(calls,[['Example','tv',{page:1}],['tv',12]]);
});

test('TMDB ambiguity, wrong year, and unrelated top results do not assign an ID', async () => {
  let detailsCalls=0;
  const deps={search:async()=>({data:{results:[{id:1,name:'同名',release_date:'2020-01-01'},{id:2,name:'同名',release_date:'2024-01-01'}]}}),details:async()=>{detailsCalls++;return {id:2,title:'同名',release_date:'2024-01-01'};}};
  assert.equal(await resolveTmdbMatchIdentity({title:'同名'},deps),null);assert.equal(detailsCalls,0);
  assert.equal((await resolveTmdbMatchIdentity({title:'同名',year:2024},deps)).key,'movie:2');
  assert.equal(await resolveTmdbMatchIdentity({title:'另一部'},deps),null);
  assert.equal(await resolveTmdbMatchIdentity({title:'同名',year:1999},deps),null);
});

test('remote season mappings use TMDB identity regardless of their display title', () => {
  const {rules,warnings}=parseAutoMatchMappingRules([
    '旧译名{[tmdbid=12;type=tv]} S02E01 -> 平台标题 S01E25 @tencent',
    'Example S02E01 -> 错误作品{[tmdbid=99;type=tv]} S01E50',
    'Example S02E01 -> 无身份的标题 S01E70',
    '电影名{[tmdbid=12;type=movie]} S02E01 -> 电影标题 S01E01'
  ].join('\n'),['tencent']);
  assert.deepEqual(warnings,[]);
  const found=collectAutoMatchCandidates(rules,{title:'Example',identityKey:'tv:12',season:2,episode:3});
  assert.equal(found.length,1);assert.equal(found[0].targetEpisode,27);assert.equal(found[0].targetTitle,'平台标题');
  assert.equal(collectAutoMatchCandidates(rules,{title:'旧译名',identityKey:'tv:404',season:2,episode:3}).length,0);
  assert.equal(collectAutoMatchCandidates(rules,{identityKey:'movie:12',season:2,episode:1})[0].targetTitle,'电影标题');
});

test('conflicting mapping IDs and platform candidates are rejected', () => {
  assert.equal(parseAutoMatchMappingRules('原名{[tmdbid=12;type=tv]} S01E01 -> 目标{[tmdbid=99;type=tv]} S01E01').rules.length,0);
  const identity={key:'tv:12',tmdbId:'12',mediaType:'tv',aliases:['示例']};
  const result=filterTmdbMatchCandidates([{animeTitle:'示例',tmdbId:99},{animeTitle:'示例',type:'movie'},{animeTitle:'示例',type:'tvseries',tmdbId:12}],identity);
  assert.equal(result.length,1);assert.equal(result[0].tmdbId,12);
  const fresh={animeId:1,source:'tencent',bangumiId:'same-video',animeTitle:'示例'};
  assert.equal(filterTmdbMatchCandidates([fresh],identity,null,[{...fresh,tmdbIdentity:{key:'tv:99'}}]).length,0);
});

test('saved identities distinguish movie and TV namespaces and reject ambiguous aliases', () => {
  const tv={key:'tv:12',tmdbId:'12',mediaType:'tv',title:'同名',aliases:['同名'],year:2020};
  const movie={...tv,key:'movie:12',mediaType:'movie'};
  const animes=[{tmdbIdentity:tv},{tmdbIdentity:movie}];
  assert.equal(findSavedTmdbIdentity(animes,{title:'同名',season:1,episode:1}).key,'tv:12');
  assert.equal(findSavedTmdbIdentity(animes,{title:'同名'}).key,'movie:12');
  assert.equal(findSavedTmdbIdentity([...animes,{tmdbIdentity:{...tv,key:'tv:99',tmdbId:'99'}}],{title:'同名',season:1}),null);
});

test('TMDB failure leaves an unresolved platform search unmatched', async () => {
  Globals.init({TMDB_API_KEY:'test-key',TOKEN:'87654321',SOURCE_ORDER:'tencent',PLATFORM_ORDER:'tencent',LOCAL_CACHE_ENABLED:'false',LOCAL_REDIS_URL:'',USE_BANGUMI_DATA:'false',TITLE_MAPPING_TABLE_URL:'',AUTO_MATCH_MAPPING_TABLE_URL:'',LOG_LEVEL:'error'});
  Globals.animes=[];Globals.episodeIds=[];Globals.searchCache=new Map();Globals.queryCacheInitialized=false;
  const source=getSourceByKey('tencent'),saved=source.search,fetch=globalThis.fetch;let calls=0;
  source.search=async()=>{calls++;return [];};globalThis.fetch=async()=>new Response('{}',{status:401});
  try{
    const response=await handleRequest(new Request('http://localhost/87654321/api/v2/match',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({fileName:'Unknown S01E01'})}),Globals.env,'node','127.0.0.1');
    const data=await response.json();assert.equal(data.isMatched,false);assert.equal(calls,1);
  }finally{source.search=saved;globalThis.fetch=fetch;}
});

test('match endpoint binds TMDB query ID to remote season rules and reuses the verified platform directory', async () => {
  Globals.init({TMDB_API_KEY:'test-key',TOKEN:'87654321',SOURCE_ORDER:'tencent',PLATFORM_ORDER:'tencent',MATCH_SEARCH_BUDGET_MS:'5',MERGE_SOURCE_PAIRS:'',LOCAL_CACHE_ENABLED:'false',LOCAL_REDIS_URL:'',USE_BANGUMI_DATA:'false',LOG_LEVEL:'error',TITLE_MAPPING_TABLE_URL:'',AUTO_MATCH_MAPPING_TABLE_URL:'https://mapping.test/tmdb-id-rules',});
  Globals.animes=[];Globals.episodeIds=[];Globals.episodeNum=10001;Globals.searchCache=new Map();Globals.lastSelectMap=new Map();Globals.queryCacheInitialized=false;
  const source=getSourceByKey('tencent'),savedSearch=source.search,savedHandle=source.handleAnimes,fetch=globalThis.fetch;
  const urls=[];let searches=0;
  globalThis.fetch=async input=>{
    const url=new URL(input);urls.push(url.href);
    if(url.hostname==='mapping.test')return new Response('旧译名{[tmdbid=12;type=tv]} S02E01 -> 平台名 S01E25 @tencent');
    if(url.pathname.endsWith('/search/tv'))return Response.json({results:[{id:12,name:'示例',original_name:'Example',first_air_date:'2020-01-01'}]});
    if(url.pathname.endsWith('/tv/12'))return Response.json({id:12,name:'示例',original_name:'Example',first_air_date:'2020-01-01',seasons:[{season_number:2,air_date:'2025-01-01'}]});
    throw new Error('Unexpected network request: '+url);
  };
  source.search=async()=>{searches++;return [];};
  source.handleAnimes=async(_raw,_title,results,details)=>{
    const anime={animeId:812,bangumiId:'official-12',animeTitle:'平台名(2025)【动漫】from tencent',source:'tencent',type:'tvseries',startDate:'2025-01-01',episodeCount:26,links:Array.from({length:26},(_,i)=>({url:`https://v.qq.com/x/cover/example/e${i+1}.html`,title:`【tencent】 第${i+1}集`}))};
    addAnime(anime,details);const {links,...dto}=anime;results.push(dto);
  };
  const request=async fileName=>{
    const response=await handleRequest(new Request('http://localhost/87654321/api/v2/match',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({fileName})}),Globals.env,'node','127.0.0.1');
    assert.equal(response.status,200);return response.json();
  };
  try{
    assert.equal((await refreshRemoteAutoMatchMappingNow()).success,true);
    let result=await request('Example S02E02');
    assert.equal(result.isMatched,true,JSON.stringify(result));assert.equal(result.tmdb.key,'tv:12');assert.match(result.matches[0].episodeTitle,/26/);
    assert.equal(urls.filter(url=>url.includes('/search/tv')).length,1);assert.equal(urls.filter(url=>url.includes('/tv/12?')).length,1);
    const count=urls.length,searchCount=searches;
    // Exercise the same model conversion used by snapshots and background refreshes.
    Globals.animes=Globals.animes.map(anime=>Anime.fromJson(JSON.parse(JSON.stringify(anime))));
    result=await request('示例 S02E02');
    assert.equal(result.isMatched,true);assert.equal(result.tmdb.key,'tv:12');assert.match(result.matches[0].episodeTitle,/26/);
    assert.equal(urls.length,count,'confirmed alias must not query TMDB again');assert.equal(searches,searchCount,'saved directory must skip platform search');
  }finally{globalThis.fetch=fetch;source.search=savedSearch;source.handleAnimes=savedHandle;}
});
async function adaptiveFixture(fileName, catalog, {tmdb=null,env={},probeDirectory=false,events=[],body={},fallbackKeyword=null,repeatMatch=false}={}) {
  Globals.init({RATE_LIMIT_MAX_REQUESTS:'0',TOKEN:'87654321',SOURCE_ORDER:'tencent',PLATFORM_ORDER:'tencent',MATCH_SEARCH_BUDGET_MS:'0',MERGE_SOURCE_PAIRS:'',LOCAL_CACHE_ENABLED:'false',LOCAL_REDIS_URL:'',USE_BANGUMI_DATA:'false',TITLE_MAPPING_TABLE:'',TITLE_MAPPING_TABLE_URL:'',AUTO_MATCH_MAPPING_TABLE:'',AUTO_MATCH_MAPPING_TABLE_URL:'',TMDB_API_KEY:'test-key',LOG_LEVEL:'error',...env});
  Globals.animes=[];Globals.episodeIds=[];Globals.episodeNum=10001;Globals.searchCache=new Map();Globals.lastSelectMap=new Map();Globals.queryCacheInitialized=false;
  const source=getSourceByKey('tencent');const saved={search:source.search,handle:source.handleAnimes,comments:source.getComments,fetch:globalThis.fetch};
  const searches=[],requests=[];
  source.search=async title=>{events.push('source:tencent');searches.push(title);return [{title}];};
  source.handleAnimes=async(raw,_title,results,details)=>{
    if(probeDirectory)await httpGet('https://v.qq.com/adaptive-directory');
    for(const item of catalog(raw[0].title)){
      const anime=structuredClone(item);addAnime(anime,details);const {links,...dto}=anime;results.push(dto);
    }
  };
  source.getComments=async()=>[{p:'1,1,16777215,test',m:'试用弹幕'}];
  globalThis.fetch=async input=>{const url=new URL(input);requests.push(url.href);events.push(url.pathname);
    if(url.hostname==='v.qq.com')return Response.json({episodes:[]});
    if(!tmdb)throw Error('明确命中不应请求TMDB');
    if(url.pathname.endsWith('/search/tv'))return Response.json({results:tmdb.results});
    if(url.pathname.includes('/season/'))return tmdb.episode ? Response.json(tmdb.episode) : new Response('',{status:404});
    if(url.pathname.includes('/tv/'))return Response.json(tmdb.details);
    throw Error('unexpected URL '+url);
  };
  try{
    const response=await handleRequest(new Request('http://localhost/87654321/api/v2/match',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({fileName,...body})}),Globals.env,'node','127.0.0.1');
    const data=await response.json();let comments=null;
    if(data.isMatched){const comment=await handleRequest(new Request('http://localhost/87654321/api/v2/comment/'+data.matches[0].episodeId),Globals.env,'node','127.0.0.1');comments=await comment.json();}
    let fallback=null;
    if(fallbackKeyword){
      const searchUrl='http://localhost/87654321/api/v2/search/anime?keyword='+encodeURIComponent(fallbackKeyword);
      const network=await handleRequest(new Request(searchUrl),Globals.env,'node','127.0.0.1');
      const cached=await handleRequest(new Request(searchUrl),Globals.env,'node','127.0.0.1');
      const otherClient=await handleRequest(new Request(searchUrl),Globals.env,'node','127.0.0.2');
      const episodes=await handleRequest(new Request('http://localhost/87654321/api/v2/search/episodes?anime='+encodeURIComponent(fallbackKeyword)+'&episode=2'),Globals.env,'node','127.0.0.1');
      fallback={network:await network.json(),cached:await cached.json(),otherClient:await otherClient.json(),episodes:await episodes.json()};
    }
    const repeated=repeatMatch ? await (await handleRequest(new Request('http://localhost/87654321/api/v2/match',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({fileName,...body})}),Globals.env,'node','127.0.0.1')).json() : null;
    return {data,searches,requests,comments,fallback,repeated};
  }finally{source.search=saved.search;source.handleAnimes=saved.handle;source.getComments=saved.comments;globalThis.fetch=saved.fetch;}
}
const fixtureAnime=(title,year=2024,id=812,type='tvseries')=>({animeId:id,bangumiId:String(id),animeTitle:`${title}(${year})【${type==='movie'?'电影':'动漫'}】from tencent`,source:'tencent',type,startDate:year+'-01-01',episodeCount:2,links:[1,2].map(i=>({url:`https://v.qq.com/x/cover/adaptive${id}/e${i}.html`,title:`【tencent】 第${i}集`}))});

test('failed animation match rejects the same-name short drama in fallback searches and caches',async()=>{
  const shortDrama={...fixtureAnime('装备我最强',2026),animeTitle:'装备我最强(2026)【短剧】from tencent',type:'短剧',episodeCount:1,
    links:[{url:'https://v.qq.com/x/cover/short/full.html',title:'【tencent】 全集'}]};
  const result=await adaptiveFixture('装备我最强 S01E02',()=>[shortDrama],{fallbackKeyword:'装备我最强',
    env:{BILIBILI_UGC_ENABLED:'false'},tmdb:{results:[{id:324502,name:'装备我最强',first_air_date:'2026-10-02'}],
      details:{id:324502,name:'装备我最强',first_air_date:'2026-10-02',genres:[{id:16}],seasons:[{season_number:1,air_date:'2026-10-02'}]}}});
  assert.equal(result.data.isMatched,false);
  assert.equal(result.data.tmdb.isAnimation,true);
  assert.deepEqual(result.fallback.network.animes,[]);
  assert.deepEqual(result.fallback.cached.animes,[]);
  assert.deepEqual(result.fallback.episodes.animes,[]);
  assert.equal(result.fallback.otherClient.animes.length,1,'another client does not inherit the failed match identity');
});

test('player metadata selects its explicit year and typed TMDB ID without title guessing', async () => {
  const catalog = () => [fixtureAnime('魔女嘉莉', 1976, 1, 'movie'), fixtureAnime('魔女嘉莉', 2026, 2)];
  const result = await adaptiveFixture('魔女嘉莉 S01E01', catalog, { body: { year: 2026, mediaType: 'tv', tmdbId: 288673 },
    tmdb: { details: { id: 288673, name: '魔女嘉莉', first_air_date: '2026-01-01', seasons: [{ season_number: 1, air_date: '2026-01-01' }] } } });
  assert.equal(result.data.isMatched, true);
  assert.equal(result.data.matches[0].animeId, 2);
  assert.equal(result.data.tmdb.key, 'tv:288673');
  assert.equal(result.requests.length, 1);
  assert(!result.requests.some(url => url.includes('/search/')));
  const conflict = await adaptiveFixture('魔女嘉莉 S01E01', () => [fixtureAnime('魔女嘉莉', 2026)], { body: { year: 1976, mediaType: 'tv' }, env: { TMDB_API_KEY: '', PROXY_URL: '' } });
  assert.equal(conflict.data.isMatched, false);
  const invalid = await adaptiveFixture('魔女嘉莉 S01E01', catalog, { body: { tmdbId: 288673 } });
  assert.equal(invalid.data.errorCode, 400);
  assert.equal(invalid.searches.length, 0);
});

test('first match with empty caches reaches official comments without TMDB',async()=>{
  const {data,requests,searches,comments}=await adaptiveFixture('示例 S01E02',()=>[fixtureAnime('示例')]);
  assert.equal(data.isMatched,true);assert.equal(data.tmdb,undefined);assert.deepEqual(searches,['示例']);assert.equal(requests.length,0);assert.equal(comments.comments[0].m,'试用弹幕');
});
test('first match rejects ambiguous remakes; explicit year selects the correct work',async()=>{
  const catalog=()=>[fixtureAnime('同名',2020,1),fixtureAnime('同名',2024,2)];
  const ambiguous=await adaptiveFixture('同名 S01E02',catalog,{tmdb:{results:[{id:1,name:'同名',first_air_date:'2020-01-01'},{id:2,name:'同名',first_air_date:'2024-01-01'}]}});
  assert.equal(ambiguous.data.isMatched,false);assert.equal(ambiguous.searches.length,1);
  const clear=await adaptiveFixture('同名 2024 S01E02',catalog);assert.equal(clear.data.isMatched,true);assert.equal(clear.data.matches[0].animeId,2);assert.equal(clear.requests.length,0);
});
test('foreign first match uses one direct TMDB identity lookup then one new platform title',async()=>{
  const result=await adaptiveFixture('Example S01E02',title=>title==='示例'?[fixtureAnime('示例')]:[],{tmdb:{results:[{id:12,name:'示例',original_name:'Example',first_air_date:'2024-01-01'}],details:{id:12,name:'示例',original_name:'Example',first_air_date:'2024-01-01'}}});
  assert.equal(result.data.isMatched,true);assert.equal(result.data.tmdb.key,'tv:12');assert.deepEqual(result.searches,['Example','示例']);assert.equal(result.requests.length,2);
});
test('TMDB revalidation of the same title reuses the source search, including misses',async()=>{
  const result=await adaptiveFixture('示例 S01E02',()=>[],{tmdb:{results:[{id:12,name:'示例',first_air_date:'2024-01-01'}],details:{id:12,name:'示例',first_air_date:'2024-01-01'}}});
  assert.equal(result.data.isMatched,false);assert.deepEqual(result.searches,['示例']);assert.equal(result.requests.length,3);
  assert.equal(result.requests.filter(url=>url.includes('/season/1/episode/2')).length,1);
});
test('TV request cannot select movie or use position for a different episode number',async()=>{
  const movie=fixtureAnime('示例',2024,1,'movie');
  assert.equal((await adaptiveFixture('示例 S01E02',()=>[movie])).data.isMatched,false);
  const numbered=fixtureAnime('示例');numbered.links=numbered.links.map((link,i)=>({...link,title:`【tencent】 第${i+11}集`}));
  assert.equal((await adaptiveFixture('示例 S01E02',()=>[numbered])).data.isMatched,false);
});

test('platform directory HTTP requests are shared across ordinary and TMDB-assisted stages',async()=>{
  const result=await adaptiveFixture('Example S01E02',title=>title==='示例'?[fixtureAnime('示例')]:[],{probeDirectory:true,tmdb:{results:[{id:12,name:'示例',original_name:'Example',first_air_date:'2024-01-01'}],details:{id:12,name:'示例',original_name:'Example',first_air_date:'2024-01-01'}}});
  assert.equal(result.data.isMatched,true);
  assert.equal(result.requests.filter(url=>url.includes('adaptive-directory')).length,1);
});

test('only the new matcher remains and removed sources cannot be configured',()=>{
  Globals.init({SOURCE_ORDER:'xigua,maiduidui,tencent',PLATFORM_ORDER:'xigua,maiduidui,tencent'});
  assert.equal(Globals.envs.tmdbMatchAssist,undefined);
  assert.equal(Globals.envs.titleToChinese,undefined);
  assert.deepEqual(Globals.envs.sourceOrderArr,['tencent']);
  assert.equal(getSourceByKey('xigua'),null);
  assert.ok(!Globals.envs.allowedPlatforms.includes('maiduidui'));
});

test('without TMDB credentials or proxy, an unresolved first match skips TMDB network requests',async()=>{
  const result=await adaptiveFixture('未知 S01E02',()=>[],{env:{TMDB_API_KEY:'',PROXY_URL:''}});
  assert.equal(result.data.isMatched,false);assert.deepEqual(result.searches,['未知']);assert.equal(result.requests.length,0);
});

const specialIdentity = {key:'tv:231620',tmdbId:'231620',mediaType:'tv',title:'现在就出发',aliases:['现在就出发'],
  seasons:[{season:3,year:2025},{season:4,year:2026}]};
const specialDetail = {id:101,season_number:0,episode_number:131,name:'第4季 先导片上',air_date:'2026-10-01'};
const specialCatalog = () => {
  const anime=fixtureAnime('现在就出发 第4季',2026,921,'variety');
  anime.links=[{url:'https://v.qq.com/x/cover/pilot/upper.html',title:'【tencent】 先导片上：沈腾沙滩十八滚'},
    {url:'https://v.qq.com/x/cover/pilot/lower.html',title:'【tencent】 先导片下：贾冰爆炒'},
    {url:'https://v.qq.com/x/cover/pilot/main.html',title:'【tencent】 第1期上：正片'}];
  anime.episodeCount=3;return anime;
};

test('TMDB S00E131 reaches the fourth-season pilot upper and its comments through POST match',async()=>{
  const result=await adaptiveFixture('现在就出发 S00E131',()=>[specialCatalog(),fixtureAnime('现在就出发 第3季',2025,922)],{
    tmdb:{results:[{id:231620,name:'现在就出发',first_air_date:'2023-01-01'}],
      details:{id:231620,name:'现在就出发',first_air_date:'2023-01-01',seasons:[{season_number:3,air_date:'2025-01-01'},{season_number:4,air_date:'2026-01-01'}]},
      episode:specialDetail}});
  assert.equal(result.data.isMatched,true,JSON.stringify(result.data));
  assert.match(result.data.matches[0].episodeTitle,/先导片上/);
  assert.ok(result.comments?.comments,JSON.stringify(result));
  assert.equal(result.comments.comments[0].m,'试用弹幕');
  assert.equal(result.requests.filter(url=>url.includes('/tv/231620/season/0/episode/131')).length,1);
  assert.deepEqual(result.searches,['现在就出发'],'fallback reuses this request’s source search');
});

test('TMDB special lookup validates episode coordinates and season year',async()=>{
  const resolve=detail=>resolveTmdbEpisodeMetadata(specialIdentity,0,131,async()=>detail);
  assert.equal((await resolve(specialDetail)).targetSeason,4);
  assert.equal(await resolve({...specialDetail,episode_number:130}),null);
  assert.equal(await resolve({...specialDetail,season_number:1}),null);
  assert.equal(await resolve({...specialDetail,air_date:'2025-10-01'}),null);
  assert.equal(await resolve(null),null);
  assert.equal(await resolve({ ...specialDetail,name:'特别篇',air_date:null}),null);
});

test('special selector rejects wrong part, season, year, date and ambiguous titles',async()=>{
  const metadata=await resolveTmdbEpisodeMetadata(specialIdentity,0,131,async()=>specialDetail);
  const episodes=anime=>anime.links.map((link,i)=>({episodeId:i+1,episodeTitle:link.title,url:link.url}));
  const choose=catalog=>selectTmdbEpisode(catalog,metadata,specialIdentity,episodes);
  assert.match(choose([specialCatalog()]).resEpisode.url,/upper/);
  const wrongPart=specialCatalog();wrongPart.links=wrongPart.links.slice(1);assert.equal(choose([wrongPart]),null);
  const wrongSeason=specialCatalog();wrongSeason.animeTitle=wrongSeason.animeTitle.replace('第4季','第3季');assert.equal(choose([wrongSeason]),null);
  const wrongYear=specialCatalog();wrongYear.animeTitle=wrongYear.animeTitle.replace('2026','2025');assert.equal(choose([wrongYear]),null);
  const wrongDate=specialCatalog();wrongDate.links[0].publishDate='2026-10-02';assert.equal(choose([wrongDate]),null);
  const ambiguous=specialCatalog();ambiguous.links.push({...ambiguous.links[0],url:'https://v.qq.com/another-pilot'});assert.equal(choose([ambiguous]),null);
  assert.equal(selectTmdbEpisode([specialCatalog()],{...metadata,title:'第131集'},specialIdentity,episodes),null);
});


test('missing TMDB special detail and ambiguous real catalog leave POST match unresolved',async()=>{
  const tmdb={results:[{id:231620,name:'现在就出发',first_air_date:'2023-01-01'}],
    details:{id:231620,name:'现在就出发',first_air_date:'2023-01-01',seasons:[{season_number:4,air_date:'2026-01-01'}]}};
  assert.equal((await adaptiveFixture('现在就出发 S00E131',()=>[specialCatalog()],{tmdb})).data.isMatched,false);
  const catalog=specialCatalog();catalog.links.push({...catalog.links[0],url:'https://v.qq.com/x/cover/pilot/duplicate.html'});
  assert.equal((await adaptiveFixture('现在就出发 S00E131',()=>[catalog],{tmdb:{...tmdb,episode:specialDetail}})).data.isMatched,false);
});


test('special fallback resolves TMDB first and obeys platform groups without a Tencent shortcut',async()=>{
  const iqiyi=getSourceByKey('iqiyi'),bilibili=getSourceByKey('bilibili');
  const saved=[iqiyi,bilibili].map(source=>({source,search:source.search,handle:source.handleAnimes,comments:source.getComments}));
  const tmdb={results:[{id:231620,name:'现在就出发',first_air_date:'2023-01-01'}],
    details:{id:231620,name:'现在就出发',first_air_date:'2023-01-01',seasons:[{season_number:4,air_date:'2026-01-01'}]},episode:specialDetail};
  try {
    for(const iqiyiHits of [true,false]) {
      const events=[];
      iqiyi.search=async()=>{events.push('source:iqiyi');return [];};
      iqiyi.handleAnimes=async(_raw,_title,results,details)=>{
        if(!iqiyiHits)return;
        const anime=specialCatalog();anime.source='iqiyi';anime.animeId=932;anime.bangumiId='iq-pilot';
        anime.animeTitle=anime.animeTitle.replace('from tencent','from iqiyi');
        anime.links=anime.links.map((link,i)=>({...link,title:link.title.replace('tencent','iqiyi'),url:`https://www.iqiyi.com/v_pilot${i}.html`}));
        addAnime(anime,details);const {links,...dto}=anime;results.push(dto);
      };
      iqiyi.getComments=async()=>[{p:'1,1,16777215,test',m:'试用弹幕'}];
      bilibili.search=async()=>{events.push('source:bilibili');return [];};bilibili.handleAnimes=async()=>{};
      const result=await adaptiveFixture('现在就出发 S00E131',()=>[specialCatalog()],{tmdb,events,
        env:{SOURCE_ORDER:'tencent,iqiyi,bilibili',PLATFORM_ORDER:'iqiyi,tencent,bilibili'}});
      assert.equal(result.data.isMatched,true,JSON.stringify(result.data));
      assert.deepEqual(events.filter(event=>event.startsWith('source:')),iqiyiHits?['source:iqiyi']:['source:iqiyi','source:tencent']);
      assert.ok(events.indexOf('/3/tv/231620/season/0/episode/131')<events.indexOf('source:iqiyi'));
      assert.match(result.data.matches[0].url,iqiyiHits?/iqiyi/:/qq\.com/);
    }
  } finally {for(const {source,search,handle,comments} of saved){source.search=search;source.handleAnimes=handle;source.getComments=comments;}}
});


const ordinaryTmdb = (episode, seasons=[{season_number:1,air_date:'2024-01-01'}]) => ({
  results:[{id:12,name:'示例',first_air_date:'2024-01-01'}],
  details:{id:12,name:'示例',first_air_date:'2024-01-01',seasons},episode
});

test('unmatched ordinary episode uses TMDB title after default paths fail and reaches comments',async()=>{
  const catalog=fixtureAnime('示例');catalog.links[0].title='【tencent】 初次交锋';catalog.links[1].title='【tencent】 迟来的信';
  const events=[];
  const result=await adaptiveFixture('示例 S01E02',()=>[catalog],{events,
    tmdb:ordinaryTmdb({season_number:1,episode_number:2,name:'迟来的信',air_date:'2024-01-02'})});
  assert.equal(result.data.isMatched,true,JSON.stringify(result.data));assert.match(result.data.matches[0].episodeTitle,/迟来的信/);
  assert.equal(result.comments.comments[0].m,'试用弹幕');
  assert.ok(events.indexOf('source:tencent')<events.indexOf('/3/tv/12/season/1/episode/2'));
  assert.deepEqual(result.searches,['示例']);
});

test('annual variety S06E15 resolves through TMDB to issue 8 upper and returns comments', async () => {
  const catalog = fixtureAnime('披荆斩棘2026', 2026, 896231, 'variety');
  catalog.animeTitle = '披荆斩棘2026(2026)【综艺】from tencent';
  catalog.links[0].title = '【tencent】 第8期上：四公炙热半场';
  catalog.links[1].title = '【tencent】 第8期下：四公炙热下半场';
  const tmdb = { results: [{ id: 131040, name: '披荆斩棘', first_air_date: '2021-01-01' }],
    details: { id: 131040, name: '披荆斩棘', first_air_date: '2021-01-01', seasons: [{ season_number: 5, air_date: '2025-01-01' }, { season_number: 6, air_date: '2026-01-01' }] },
    episode: { season_number: 6, episode_number: 15, name: '第8期上:四公炙热半场', air_date: '2026-10-02' } };
  const result = await adaptiveFixture('披荆斩棘 S06E15', () => [catalog], { tmdb });
  assert.equal(result.data.isMatched, true, JSON.stringify(result.data));
  assert.match(result.data.matches[0].episodeTitle, /第8期上/);
  assert.equal(result.comments.comments[0].m, '试用弹幕');
  for (const changed of [
    { ...catalog, type: 'tvseries', animeTitle: '披荆斩棘2026(2026)【电视剧】from tencent' },
    { ...catalog, startDate: '2025-01-01' },
    { ...catalog, animeTitle: '披荆斩棘2025(2025)【综艺】from tencent', startDate: '2025-01-01' },
    { ...catalog, links: [catalog.links[1]] }
  ]) assert.equal((await adaptiveFixture('披荆斩棘 S06E15', () => [changed], { tmdb })).data.isMatched, false);
  const ambiguous = { ...tmdb, details: { ...tmdb.details, seasons: [...tmdb.details.seasons, { season_number: 7, air_date: '2026-02-01' }] } };
  assert.equal((await adaptiveFixture('披荆斩棘 S06E15', () => [catalog], { tmdb: ambiguous })).data.isMatched, false);
});

test('unmatched ordinary variety episode resolves issue and part without using its array index',async()=>{
  const catalog=specialCatalog();catalog.animeTitle=catalog.animeTitle.replace('现在就出发','示例');
  const result=await adaptiveFixture('示例 S04E01',()=>[catalog],{tmdb:ordinaryTmdb(
    {season_number:4,episode_number:1,name:'第1期上',air_date:'2026-10-04'},[{season_number:4,air_date:'2026-01-01'}])});
  assert.equal(result.data.isMatched,true,JSON.stringify(result.data));assert.match(result.data.matches[0].episodeTitle,/第1期上/);
  assert.ok(!result.data.matches[0].url.includes('upper'));
});
// 爱奇艺等官方目录把「第N期上 主标题」与后续副标题拼进同一条目，上下篇标记不在末尾；
// 目录序位（第3项=下班吃饭啦第1期）与 TMDB 集号不一致，标题比对必须仍能定位第2期上。
const compoundVarietyTitles = [
  '【iqiyi】 第1期上 胡军李乃文懵圈助理0帧上岗 第1期上 胡军李乃文懵圈助理0帧上岗 瞿颖带硬汉拼豆编狗窝',
  '【iqiyi】 第1期下 胡军李乃文失误各罚500元 第1期下 胡军李乃文失误各罚500元？瞿颖变嘴替现场教做节目',
  '【iqiyi】 下班吃饭啦第1期 李乃文小助理太敬业 下班吃饭啦第1期 李乃文下班不忘规划次日行程 胡军传授健身经验',
  '【iqiyi】 第2期上 胡军李乃文弄丢佟丽娅裙子 第2期上 懵登助理再上线 胡军李乃文弄丢佟丽娅演出服',
  '【iqiyi】 第2期下 李乃文胡军用挂烫机烫假发 第2期下 李乃文胡军用挂烫机烫假发 佟丽娅送走心礼物'
];
const compoundVarietyCatalog = () => {
  const anime=fixtureAnime('大哥小助理',2026,857835,'variety');
  anime.animeTitle='大哥小助理(2026)【综艺】from iqiyi';
  anime.links=compoundVarietyTitles.map((title,i)=>({url:`https://www.iqiyi.com/v_compound${i}.html`,title}));
  anime.episodeCount=compoundVarietyTitles.length;
  return anime;
};
const compoundVarietyTmdb = { results: [{ id: 331649, name: '大哥小助理', first_air_date: '2026-01-01' }],
  details: { id: 331649, name: '大哥小助理', first_air_date: '2026-01-01',
    seasons: [{ season_number: 0, air_date: '2026-01-01' }, { season_number: 1, air_date: '2026-01-01' }] },
  episode: { season_number: 1, episode_number: 3, name: '第2期上:胡军李乃文弄丢佟丽娅裙子', air_date: '2026-08-21' } };

test('compound official variety titles resolve issue and part without using the catalog position', async () => {
  const identity = { key: 'tv:331649', tmdbId: '331649', mediaType: 'tv', title: '大哥小助理',
    aliases: ['大哥小助理'], year: 2026, seasons: [{ season: 0, year: 2026 }, { season: 1, year: 2026 }] };
  const metadata = await resolveTmdbEpisodeMetadata(identity, 1, 3, async () => compoundVarietyTmdb.episode);
  const anime = compoundVarietyCatalog();
  const episodes = () => anime.links.map((link, i) => ({ episodeId: i + 1, episodeTitle: link.title, url: link.url }));
  const chosen = selectTmdbEpisode([anime], metadata, identity, episodes);
  assert.equal(chosen.resEpisode.episodeId, 4, 'locates 第2期上 rather than the third catalog entry');
  const shanghai = { ...anime, links: [{ url: 'https://www.iqiyi.com/v_shanghai', title: '【iqiyi】 第2期上海特辑 胡军李乃文狂奔' }] };
  assert.equal(selectTmdbEpisode([shanghai], metadata, identity,
    () => shanghai.links.map((link, i) => ({ episodeId: i + 1, episodeTitle: link.title, url: link.url }))), null,
    '「上海」 must not read as the upper-part marker');
});

test('compound official variety titles reach the right episode and comments through POST match', async () => {
  // 用腾讯源跑通完整链路（含取弹幕），仅保留官方目录那种「期+上下篇+副标题」拼接的标题形状。
  const catalog = () => { const anime = compoundVarietyCatalog();
    anime.links = anime.links.map((link, i) => ({ url: `https://v.qq.com/x/cover/compound${i}.html`,
      title: link.title.replace('【iqiyi】', '【tencent】') }));
    return [anime]; };
  const result = await adaptiveFixture('大哥小助理 S01E03 第2期上：胡军李乃文弄丢佟丽娅裙子',
    catalog, { tmdb: compoundVarietyTmdb });
  assert.equal(result.data.isMatched, true, JSON.stringify(result.data));
  assert.match(result.data.matches[0].episodeTitle, /第2期上/);
  assert.ok(!/下班吃饭啦/.test(result.data.matches[0].episodeTitle), 'must not bind to the third catalog entry');
  assert.equal(result.comments.comments[0].m, '试用弹幕');
});

// 线上同一部综艺有两种播放器文件名：
//   A「大哥小助理 S01E03 第2期上：胡军李乃文弄丢佟丽娅裙子」——名字和期号都齐了，直接定位官方分集；
//   B「大哥小助理 S01E03」——文件名没有期号，只能由 TMDB 分集身份给出（第3集=第2期上）。
// 下面的 catalog 换成可走评论链路的形式。
const playerFileNameA = '大哥小助理 S01E03 第2期上：胡军李乃文弄丢佟丽娅裙子';
const playerCatalog = () => { const anime = compoundVarietyCatalog();
  anime.links = anime.links.map((link, i) => ({ url: `https://v.qq.com/x/cover/player${i}.html`,
    title: link.title.replace('【iqiyi】', '【tencent】') }));
  return [anime]; };

test('player file name A yields the variety identity without TMDB', () => {
  const fragment = extractVarietyFragment(playerFileNameA);
  assert.equal(fragment, '第2期上：胡军李乃文弄丢佟丽娅裙子');
  assert.equal(varietyKey(fragment), 'main:2:upper');
  const anime = compoundVarietyCatalog();
  const episodes = anime.links.map((link, i) => ({ episodeId: i + 1, episodeTitle: link.title, url: link.url }));
  assert.equal(selectVarietyEpisodeByKey([anime], varietyKey(fragment), () => episodes).resEpisode.episodeId, 4,
    'locates 第2期上 rather than the third catalog entry');
  assert.equal(selectVarietyEpisodeByKey([anime], 'main:2:', () => episodes), null, 'a bare issue number stays ambiguous');
  assert.equal(selectVarietyEpisodeByKey([anime], null, () => episodes), null);
  assert.equal(extractVarietyFragment('大哥小助理 S01E03'), '', 'file name B carries no issue marker');
  assert.equal(varietyKey(extractVarietyFragment('大哥小助理 S01E03')), null);
});

test('player match request A resolves through the file name with TMDB disabled', async () => {
  const result = await adaptiveFixture(playerFileNameA, playerCatalog, { env: { TMDB_API_KEY: '', PROXY_URL: '' } });
  assert.equal(result.data.isMatched, true, JSON.stringify(result.data));
  assert.match(result.data.matches[0].episodeTitle, /第2期上/);
  assert.ok(!/下班吃饭啦/.test(result.data.matches[0].episodeTitle), 'must not bind to the third catalog entry');
  assert.equal(result.comments.comments[0].m, '试用弹幕');
  assert.deepEqual(result.requests, [], 'A 不需要任何网络请求（含 TMDB）');
});

// 官方平台没有可匹配分集时，番剧/国外平台走 B站投稿兜底：返回一个可分集，播放器再去取弹幕。
test('unmatched overseas show falls back to a B station submission', async () => {
  const catalog = () => { const anime = fixtureAnime('假面骑士麦斯', 2026, 778899, '动漫');
    anime.source = 'bahamut'; anime.animeTitle = '假面骑士麦斯(2026)【动漫】from bahamut';
    anime.links = [1, 2, 3].map(i => ({ url: `https://ani.gamer.com.tw/animeRef.php?sn=${i}`, title: `【bahamut】 第0${i}集` }));
    return [anime]; };
  const bilibili = getSourceByKey('bilibili');
  const saved = { prepare: ugcSupplement.prepare, comments: bilibili.getComments };
  bilibili.getComments = async () => [{ p: '1,1,16777215,ugc', m: '投稿弹幕' }];
  ugcSupplement.prepare = async () => ({ result: { failures: [], accepted: [4242,4343].map(cid=>({cid,comments:[{p:'1,1,25,16777215',m:'投稿弹幕'}],timeline:{status:'metadata-matched',offsetSeconds:0,validRange:[0,100]}})), candidates: [
    { bvid: 'BV1ugcfallback', cid: 4242, page: 4, part: '第04话 麦斯登场',
      url: 'https://www.bilibili.com/video/BV1ugcfallback/?p=4', searchCount: 300, evidence: { episodeTitleMatched: false } },
    { bvid: 'BV1ugcbest', cid: 4343, page: 4, part: '第04话 麦斯登场',
      url: 'https://www.bilibili.com/video/BV1ugcbest/?p=4', searchCount: 900, evidence: { episodeTitleMatched: true } }] } });
  try {
    const result = await adaptiveFixture('假面骑士麦斯 S01E04', catalog, { env: { TMDB_API_KEY: '', PROXY_URL: '', BILIBILI_UGC_ENABLED: 'true' } });
    assert.equal(result.data.isMatched, true, JSON.stringify(result.data));
    assert.match(result.data.matches[0].animeTitle, /B站投稿/);
    assert.equal(result.data.matches[0].episodeTitle, '第04集');
    assert.equal(result.data.matches[0].url, 'bilibili:https://www.bilibili.com/video/BV1ugcbest/?p=4$$$bilibili:https://www.bilibili.com/video/BV1ugcfallback/?p=4', '合格投稿保留在同一分集里');
    assert.equal(result.comments.comments[0].m, '投稿弹幕');
  } finally { ugcSupplement.prepare = saved.prepare; bilibili.getComments = saved.comments; }
});

test('confirmed animation ignores same-name short drama and returns a registered nonempty UGC source',async()=>{
  const shortDrama={...fixtureAnime('装备我最强',2026),animeTitle:'装备我最强(2026)【短剧】from tencent',type:'短剧',episodeCount:1,
    links:[{url:'https://v.qq.com/x/cover/short/full.html',title:'【tencent】 全集'}]};
  const saved=ugcSupplement.prepare;
  let calls=0;
  ugcSupplement.prepare=async()=>{calls++;return {result:{failures:[],candidates:[
    {bvid:'BVempty',cid:1,page:1,url:'https://www.bilibili.com/video/BVempty/',searchCount:9999,evidence:{}},
    {bvid:'BVvalid',cid:2,page:2,url:'https://www.bilibili.com/video/BVvalid/?p=2',part:'第2话',searchCount:2,precision:1,evidence:{}},
    {bvid:'BVmore',cid:3,page:1,url:'https://www.bilibili.com/video/BVmore/?p=1',part:'第2话',searchCount:126,precision:0.625,evidence:{}}],
    accepted:[{cid:2,comments:[{p:'1,1,25,16777215',m:'有效投稿弹幕'}],timeline:{status:'metadata-matched',offsetSeconds:0,validRange:[0,100]}},
      {cid:3,comments:[{p:'1,1,25,16777215',m:'有效投稿弹幕'},...Array.from({length:126},(_,i)=>({p:`${i+2},1,25,16777215`,m:'更多弹幕'+i}))],timeline:{status:'metadata-matched',offsetSeconds:0,validRange:[0,200]}}]}};};
  try{
    const result=await adaptiveFixture('装备我最强 S01E02',()=>[shortDrama],{fallbackKeyword:'装备我最强',env:{BILIBILI_UGC_ENABLED:'true'},
      tmdb:{results:[{id:324502,name:'装备我最强',first_air_date:'2026-10-02'}],
        details:{id:324502,name:'装备我最强',first_air_date:'2026-10-02',genres:[{id:16}],seasons:[{season_number:1,air_date:'2026-10-02'}]}}});
    assert.equal(result.data.isMatched,true);
    assert.match(result.data.matches[0].animeTitle,/B站投稿/);
    assert.equal(result.data.matches.length,1,'多个投稿仍返回一个播放器源');
    assert.equal(result.data.matches[0].url,'bilibili:https://www.bilibili.com/video/BVmore/?p=1$$$bilibili:https://www.bilibili.com/video/BVvalid/?p=2');
    assert.equal(result.comments.comments[0]?.m,'有效投稿弹幕',JSON.stringify(result.comments));
    assert.equal(result.comments.comments.length,127,'精确标题的少量弹幕与其他合格投稿合并，并去除重复');
    for(const response of [result.fallback.network,result.fallback.cached,result.fallback.episodes]){
      assert.equal(response.animes.length,1,JSON.stringify({response,stored:Globals.animes}));
      assert.match(response.animes[0].animeTitle,/B站投稿/);
    }
    assert.equal(calls,1,'generated source must not recursively supplement itself');
    assert(!result.requests.some(url=>url.includes('bilibili.com')),'comment request reuses validated comments');
    const source=getSourceByKey('bilibili'),savedGet=source.getEpisodeDanmu,savedFormat=source.formatComments;
    const fetched=[];
    try {
      source.getEpisodeDanmu=async url=>{fetched.push(url);return [{p:'1,1,25,16777215',m:'有效投稿弹幕'},
        ...(url.includes('BVmore')?Array.from({length:126},(_,i)=>({p:`${i+2},1,25,16777215`,m:'更多弹幕'+i})):[])];};
      source.formatComments=comments=>comments;
      Globals.commentCache.clear();
      const refreshed=await (await handleRequest(new Request('http://localhost/87654321/api/v2/comment/'+result.data.matches[0].episodeId),Globals.env,'node','127.0.0.1')).json();
      assert.equal(refreshed.comments.length,127,'缓存失效后仍读取全部合格投稿并去重');
      assert.equal(fetched.length,2);
      assert.equal(calls,1,'缓存刷新不重新匹配作品');
    } finally {source.getEpisodeDanmu=savedGet;source.formatComments=savedFormat;}
  }finally{ugcSupplement.prepare=saved;}
});

test('UGC fallback stays off for domestic official platforms', async () => {
  const catalog = () => { const anime = fixtureAnime('示例', 2026, 778900, '电视剧');
    anime.links = [1, 2, 3].map(i => ({ url: `https://v.qq.com/x/cover/domestic/e${i}.html`, title: `【tencent】 第0${i}集` }));
    return [anime]; };
  const saved = ugcSupplement.search;
  let searched = 0;
  ugcSupplement.search = async () => { searched++; return { candidates: [], failures: [] }; };
  try {
    const result = await adaptiveFixture('示例 S01E04', catalog, { env: { TMDB_API_KEY: '', PROXY_URL: '', BILIBILI_UGC_ENABLED: 'true' } });
    assert.equal(result.data.isMatched, false, JSON.stringify(result.data));
    assert.equal(searched, 0, '国内官方平台不做投稿兜底');
  } finally { ugcSupplement.search = saved; }
});

// 线上真实故障：《快乐老家》S01E01 命中了「第6期」——imgo 集标题以日期开头，
// 日期里的日（2026-08-01 的 -01）被当成集号 1，而真正的第1期是 2026-06-28（提取值 28）。
test('date-prefixed imgo titles resolve to the requested episode', async () => {
  const catalog = () => { const anime = fixtureAnime('快乐老家', 2026, 7008382, '综艺');
    anime.source = 'imgo'; anime.animeTitle = '快乐老家(2026)【综艺】from imgo';
    anime.links = [
      { url: 'https://www.mgtv.com/b/883387/1.html', title: '【imgo】 2026-06-28 第1期：中古艺人旧事秘闻起底' },
      { url: 'https://www.mgtv.com/b/883387/6.html', title: '【imgo】 2026-08-01 第6期：一起许下心愿放水灯吧' }];
    return [anime]; };
  const result = await adaptiveFixture('快乐老家 S01E01 第1期：小朋友变成老朋友 我们依然是好朋友', catalog,
    { env: { TMDB_API_KEY: '', PROXY_URL: '' } });
  assert.equal(result.data.isMatched, true, JSON.stringify(result.data));
  assert.match(result.data.matches[0].episodeTitle, /第1期/);
  assert.ok(!/第6期/.test(result.data.matches[0].episodeTitle), '日期里的 -01 不能当成第1期');
});

// 芒果部分综艺把上下篇写在冒号后的副标题末尾（第1期：初舞台（上））；
// episodeText 在冒号处截断会丢掉上下篇，导致两条第1期 key 相同而无法定位。
test('variety part marker after the colon keeps the episode distinct', () => {
  assert.equal(varietyKey('【imgo】 2026-08-15 第1期：初舞台（上）'), 'main:1:upper');
  assert.equal(varietyKey('【imgo】 2026-08-16 第1期：初舞台（下）'), 'main:1:lower');
  assert.equal(varietyKey('【imgo】 2026-08-28 第3期上：二公重组部落'), 'main:3:upper', '期号后紧跟的写法不变');
  assert.equal(varietyKey('【tencent】 先导片下：贾冰爆炒'), 'pilot::lower', '冒号前末尾的写法不变');
  const anime = { animeId: 896231, bangumiId: '896231', source: 'imgo', type: '综艺', startDate: '2026-01-01',
    animeTitle: '披荆斩棘2026(2026)【综艺】from imgo', links: [
      { url: 'https://www.mgtv.com/b/896231/1.html', title: '【imgo】 2026-08-15 第1期：初舞台（上）' },
      { url: 'https://www.mgtv.com/b/896231/2.html', title: '【imgo】 2026-08-16 第1期：初舞台（下）' }] };
  const episodes = anime.links.map((link, i) => ({ episodeId: i + 1, episodeTitle: link.title, url: link.url }));
  const key = varietyKey(extractVarietyFragment('披荆斩棘2026 S06E01 第1期：初舞台（上）'));
  assert.equal(key, 'main:1:upper');
  assert.equal(selectVarietyEpisodeByKey([anime], key, () => episodes).resEpisode.episodeId, 1);
});

test('player match request with only SxxExx resolves through the TMDB episode identity', async () => {
  const result = await adaptiveFixture('大哥小助理 S01E03', playerCatalog, { tmdb: compoundVarietyTmdb });
  assert.equal(result.data.isMatched, true, JSON.stringify(result.data));
  assert.match(result.data.matches[0].episodeTitle, /第2期上/);
  assert.ok(!/下班吃饭啦/.test(result.data.matches[0].episodeTitle), 'must not bind to the third catalog entry');
  assert.equal(result.comments.comments[0].m, '试用弹幕');
});

test('player match request with only SxxExx stays unmatched when TMDB is off', async () => {
  const result = await adaptiveFixture('大哥小助理 S01E03', playerCatalog, { env: { TMDB_API_KEY: '', PROXY_URL: '' } });
  assert.equal(result.data.isMatched, false, JSON.stringify(result.data));
});

test('episode airing after New Year still resolves in the original season catalog',async()=>{
  const catalog=fixtureAnime('示例');catalog.links[0].title='【tencent】 初次交锋';catalog.links[1].title='【tencent】 迟来的信';
  const result=await adaptiveFixture('示例 S01E02',()=>[catalog],{tmdb:ordinaryTmdb({season_number:1,episode_number:2,name:'迟来的信',air_date:'2025-01-01'})});
  assert.equal(result.data.isMatched,true,JSON.stringify(result.data));
});

test('unmatched ordinary episode rejects generic numbering, wrong coordinates and duplicate subtitles',async()=>{
  const catalog=fixtureAnime('示例');catalog.links[0].title='【tencent】 第11集 初次交锋';catalog.links[1].title='【tencent】 第12集：迟来的信';
  const detail={season_number:1,episode_number:2,name:'迟来的信',air_date:'2024-01-02'};
  const match=episode=>adaptiveFixture('示例 S01E02',()=>[catalog],{tmdb:ordinaryTmdb(episode)});
  assert.equal((await match(detail)).data.isMatched,true);
  assert.equal((await match({...detail,name:'第2集'})).data.isMatched,false);
  assert.equal((await match({...detail,season_number:2})).data.isMatched,false);
  assert.equal((await match({...detail,episode_number:3})).data.isMatched,false);
  catalog.links.push({...catalog.links[1],url:'https://v.qq.com/x/cover/duplicate/late-letter.html'});
  assert.equal((await match(detail)).data.isMatched,false);
});

test('real per-video date can resolve a generic TMDB episode only when unique',async()=>{
  const identity={key:'tv:12',tmdbId:'12',mediaType:'tv',title:'示例',aliases:['示例'],year:2024,seasons:[{season:1,year:2024}]};
  const metadata=await resolveTmdbEpisodeMetadata(identity,1,2,async()=>({season_number:1,episode_number:2,name:'第2集',air_date:'2024-02-03'}));
  const catalog=fixtureAnime('示例');catalog.links[1].publishDate='2024-02-03';
  const episodes=anime=>anime.links.map((link,i)=>({episodeId:i+1,episodeTitle:link.title,url:link.url,airDate:'2024-02-03'}));
  assert.equal(selectTmdbEpisode([catalog],metadata,identity,episodes).resEpisode.episodeId,2);
  delete catalog.links[1].publishDate;
  assert.equal(selectTmdbEpisode([catalog],metadata,identity,episodes),null,'DTO dates do not identify platform episodes');
  catalog.links.forEach(link=>link.publishDate='2024-02-03');
  assert.equal(selectTmdbEpisode([catalog],metadata,identity,episodes),null);
});


test('ordinary TMDB fallback processes all group members and returns their configured merge before skipping later groups',async()=>{
  const iqiyi=getSourceByKey('iqiyi'),bilibili=getSourceByKey('bilibili');
  const saved=[iqiyi,bilibili].map(source=>({source,search:source.search,handle:source.handleAnimes,comments:source.getComments}));
  let iqiyiHandles=0,bilibiliHandles=0;
  const catalog=fixtureAnime('示例');catalog.links[0].title='【tencent】 初次交锋';catalog.links[1].title='【tencent】 迟来的信';
  try {
    iqiyi.search=async()=>[];
    iqiyi.handleAnimes=async(_raw,_title,results,details)=>{
      iqiyiHandles++;const item=structuredClone(catalog);item.source='iqiyi';item.animeId=934;item.bangumiId='iq-normal';
      item.animeTitle=item.animeTitle.replace('from tencent','from iqiyi');
      item.links=item.links.map((link,i)=>({...link,title:link.title.replace('tencent','iqiyi'),url:`https://www.iqiyi.com/v_normal${i}.html`}));
      addAnime(item,details);const {links,...dto}=item;results.push(dto);
    };
    iqiyi.getComments=async()=>[{p:'1,1,16777215,test',m:'试用弹幕'}];
    bilibili.search=async()=>[];bilibili.handleAnimes=async()=>{bilibiliHandles++;};
    const result=await adaptiveFixture('示例 S01E02',()=>[catalog],{tmdb:ordinaryTmdb({season_number:1,episode_number:2,name:'迟来的信',air_date:'2024-01-02'}),
      env:{SOURCE_ORDER:'tencent,iqiyi,bilibili',PLATFORM_ORDER:'tencent&iqiyi,bilibili',MERGE_SOURCE_PAIRS:'tencent&iqiyi'}});
    assert.equal(result.data.isMatched,true,JSON.stringify(result.data));
    assert.ok(result.data.matches[0].url.includes('$$$'),'matching response must carry all configured sources');
    assert.equal(iqiyiHandles,1,'the completed group directory is reused by subsequent stages');
    // 常规季集选择失败后会用 TMDB 分集身份在本平台组内再定位一次：命中即停止，
    // 因此后续平台组只在第一个失败阶段被搜索过一次，第二个阶段不再遍历它。
    assert.equal(bilibiliHandles,1,'the successful metadata stage stops before searching the later group again');
    assert.equal(result.requests.filter(url=>url.includes('/season/1/episode/2')).length,1);
    const savedPrepare=ugcSupplement.prepare,savedSupplement=ugcSupplement.supplement;
    const mergedSources=[getSourceByKey('tencent'),iqiyi].map(source=>({source,get:source.getEpisodeDanmu,format:source.formatComments}));
    try {
      for(const {source} of mergedSources){source.getEpisodeDanmu=async()=>[{p:'1,1,16777215,test',m:'试用弹幕'}];source.formatComments=comments=>comments;}
      for(const contributes of [false,true]) {
        ugcSupplement.prepare=async(_context,options)=>({result:{candidates:[],failures:[],accepted:contributes?
          [{cid:2,comments:[{p:'2,1,16777215,ugc',m:'投稿补充'}],timeline:{status:'metadata-matched',validRange:[0,100],offsetSeconds:0}}]:[]},
          cacheState:'hit',durationMs:0,budgetMs:5000,logger:options.logger});
        ugcSupplement.supplement=async(context,base,options)=>ugcSupplement.settle(context,base,
          await(options.prepared||ugcSupplement.prepare(context,options)));
        const merged=await adaptiveFixture('示例 S01E02',()=>[catalog],{repeatMatch:true,tmdb:ordinaryTmdb({season_number:1,episode_number:2,name:'迟来的信',air_date:'2024-01-02'}),
          env:{SOURCE_ORDER:'tencent,iqiyi,bilibili',PLATFORM_ORDER:'tencent&iqiyi,bilibili',MERGE_SOURCE_PAIRS:'tencent&iqiyi',BILIBILI_UGC_ENABLED:'true'}});
        assert.equal(merged.data.matches.length,1,'UGC stays inside the configured merged result');
        assert.equal(merged.data.matches[0].animeTitle.includes('B站投稿'),contributes,'label requires actual added comments');
        assert.equal(merged.repeated.matches[0].animeTitle.includes('B站投稿'),contributes,'cached contribution keeps the label on repeated matching');
        assert.equal(merged.comments.comments.some(comment=>comment.m==='投稿补充'),contributes);
        assert.ok(merged.comments.comments.some(comment=>comment.m==='试用弹幕'));
      }
    } finally {ugcSupplement.prepare=savedPrepare;ugcSupplement.supplement=savedSupplement;
      for(const {source,get,format} of mergedSources){source.getEpisodeDanmu=get;source.formatComments=format;}}
  } finally {for(const {source,search,handle,comments} of saved){source.search=search;source.handleAnimes=handle;source.getComments=comments;}}
});


test('S00 without usable TMDB episode metadata never falls back to ordinary catalog numbering',async()=>{
  const tmdb={results:[{id:231620,name:'现在就出发',first_air_date:'2023-01-01'}],
    details:{id:231620,name:'现在就出发',first_air_date:'2023-01-01'}};
  const result=await adaptiveFixture('现在就出发 S00E131',()=>[specialCatalog()],{tmdb});
  assert.equal(result.data.isMatched,false);assert.deepEqual(result.searches,[]);
});

const pureCatalog = () => {
  const anime = fixtureAnime('现在就出发 第4季', 2026, 941, 'variety');
  anime.links = [{ url: 'https://v.qq.com/x/cover/mzc002001bk7moh/d410224wohg.html',
    title: '【tencent】 先导片·沙滩小黑脚纯享：四旬老人沈腾四脚朝天', publishDate: '2026-10-01' }];
  anime.episodeCount = 1;
  return anime;
};
const pureDetail = { id: 103, season_number: 0, episode_number: 133,
  name: '先导片·沙滩小黑脚纯享', air_date: '2026-10-01' };

test('S00E133 matches official main title with added description through POST and comments', async () => {
  const result = await adaptiveFixture('现在就出发 S00E133', () => [pureCatalog()], {
    tmdb: { results: [{ id: 231620, name: '现在就出发', first_air_date: '2023-01-01' }],
      details: { id: 231620, name: '现在就出发', first_air_date: '2023-01-01',
        seasons: [{ season_number: 4, air_date: '2026-01-01' }] }, episode: pureDetail } });
  assert.equal(result.data.isMatched, true, JSON.stringify(result.data));
  assert.equal(result.data.matches[0].url, pureCatalog().links[0].url);
  assert.ok(result.comments);
});

test('main-title matching rejects short prefixes, other categories, dates and duplicate videos', async () => {
  const metadata = await resolveTmdbEpisodeMetadata(specialIdentity, 0, 133, async () => pureDetail);
  const episodes = anime => anime.links.map((link, i) => ({ episodeId: i + 1, episodeTitle: link.title, url: link.url }));
  const choose = catalog => selectTmdbEpisode([catalog], metadata, specialIdentity, episodes);
  assert.ok(choose(pureCatalog()));
  for (const title of ['先导片·沙滩小黑脚：四旬老人沈腾四脚朝天',
    '先导片·沙滩小黑脚精编：四旬老人沈腾四脚朝天', '先导片·沙滩小黑脚纯享加长：四旬老人沈腾四脚朝天',
    '第133集：其他内容']) {
    const anime = pureCatalog(); anime.links[0].title = title;
    assert.equal(choose(anime), null, title);
  }
  const wrongDate = pureCatalog(); wrongDate.links[0].publishDate = '2026-10-02';
  assert.equal(choose(wrongDate), null);
  const duplicate = pureCatalog(); duplicate.links.push({ ...duplicate.links[0], url: 'https://v.qq.com/duplicate' });
  assert.equal(choose(duplicate), null);
});


test('a yearless request keeps the selected version despite a same-title cached TMDB identity', async t => {
  Globals.init({ TOKEN_AUTH_DISABLED: 'true', LOG_LEVEL: 'error', SOURCE_ORDER: 'tencent,youku',
    PLATFORM_ORDER: 'tencent,youku', MERGE_SOURCE_PAIRS: '', CUSTOM_MERGE_RULES: '',
    LOCAL_CACHE_ENABLED: 'false', LOCAL_REDIS_URL: '', USE_BANGUMI_DATA: 'false',
    TITLE_MAPPING_TABLE: '', TITLE_MAPPING_TABLE_URL: '', AUTO_MATCH_MAPPING_TABLE: '',
    AUTO_MATCH_MAPPING_TABLE_URL: '', TMDB_API_KEY: '', BILIBILI_UGC_ENABLED: 'false',
    REMEMBER_LAST_SELECT: 'true', MATCH_FAST_ENABLED: 'false' });
  Globals.animes = []; Globals.episodeIds = []; Globals.episodeNum = 10001;
  Globals.searchCache = new Map(); Globals.lastSelectMap = new Map();
  const animation = fixtureAnime('武神主宰', 2020, 9901);
  animation.type = '3D动漫';
  animation.links = [{ title: '【tencent】 武神主宰 第3话', url: 'https://v.qq.com/x/cover/wushen/ep3.html' }];
  const drama = { ...fixtureAnime('武神主宰', 2023, 9902), source: 'youku',
    animeTitle: '武神主宰(2023)【电视剧】from youku', type: '电视剧',
    links: [{ title: '【youku】 第3集 武神主宰 03', url: 'https://v.youku.com/v_show/id_wushen3.html' }],
    tmdbIdentity: { key: 'tv:228707', tmdbId: '228707', mediaType: 'tv', title: '武神主宰',
      aliases: ['武神主宰'], year: 2023, seasons: [{ season: 1, year: 2023 }] } };
  addAnime(animation); addAnime(drama);
  setPreferForTitle('武神主宰', animation.animeId, 'tencent', 1);
  for (const [key, anime] of [['tencent', animation], ['youku', drama]]) {
    const source = getSourceByKey(key);
    t.mock.method(source, 'search', async () => []);
    t.mock.method(source, 'handleAnimes', async (_raw, _title, results, details) => {
      addAnime(anime, details); const { links, ...dto } = anime; results.push(dto);
    });
  }
  t.mock.method(globalThis, 'fetch', async input => new URL(input).pathname.endsWith('/tv/228707')
    ? Response.json({ id: 228707, name: '武神主宰', first_air_date: '2023-06-14',
      seasons: [{ season_number: 1, air_date: '2023-06-14' }] })
    : Response.json({ results: [] }));
  const match = async body => (await handleRequest(new Request('http://localhost/api/v2/match', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }), Globals.env, 'node', '127.0.0.1')).json();
  const selected = await match({ fileName: '武神主宰 S01E03 第 3 集' });
  assert.equal(selected.isMatched, true);
  assert.equal(selected.matches[0].animeId, animation.animeId);
  const explicitYear = await match({ fileName: '武神主宰 S01E03 第 3 集', year: 2023 });
  assert.equal(explicitYear.isMatched, true);
  assert.equal(explicitYear.matches[0].animeId, drama.animeId, 'an explicit request year still takes precedence');
  const explicitId = await match({ fileName: '武神主宰 S01E03 第 3 集', tmdbId: 228707, mediaType: 'tv' });
  assert.equal(explicitId.isMatched, true);
  assert.equal(explicitId.matches[0].animeId, drama.animeId, 'an explicit TMDB identity still takes precedence');
});

test('续季使用全剧首播年份时匹配第三季', async () => {
  const title = 'Classroom of the Elite';
  const third = fixtureAnime(title + ' 第三季', 2024, 803);
  const first = fixtureAnime(title, 2017, 801);
  const tmdb = {results:[{id:803,name:title,first_air_date:'2017-07-12'}],
    details:{id:803,name:title,first_air_date:'2017-07-12',seasons:[
      {season_number:1,air_date:'2017-07-12'}, {season_number:3,air_date:'2024-01-03'}]}};
  const offline = await adaptiveFixture(title + ' (2017) - S03E01', () => [first, third], {env:{TMDB_API_KEY:'',PROXY_URL:''}});
  assert.equal(offline.data.matches?.[0]?.animeId, third.animeId);
  const result = await adaptiveFixture(title + ' (2017) - S03E01', () => [first, third], {tmdb});
  assert.equal(result.data.matches?.[0]?.animeId, third.animeId);
});

test('episode air year confirms a long-running show filename year', async () => {
  const calls = [];
  const deps = {
    search: async (title, type) => { calls.push(['search', title, type]); return { data: { results: [
      { id: 328567, name: '凡人修仙传', first_air_date: '2026-05-01' },
      { id: 223911, name: '仙逆', first_air_date: '2023-09-25' },
    ] } }; },
    details: async (type, id) => { calls.push(['details', type, id]); return { id,
      name: id === 223911 ? '仙逆' : '凡人修仙传', first_air_date: id === 223911 ? '2023-09-25' : '2026-05-01',
      seasons: [{ season_number: 1, air_date: id === 223911 ? '2023-09-25' : '2026-05-01' }] }; },
    getTmdbMatchEpisode: async (id, season, episode) => { calls.push(['episode', id, season, episode]); return { air_date: '2026-08-02' }; },
  };
  const identity = await resolveTmdbMatchIdentity({ title: '仙逆', season: 1, episode: 152, year: 2026 }, deps);
  assert.equal(identity.key, 'tv:223911');assert.equal(identity.year, 2023);
  assert.equal(identity.seasonYear, 2023);assert.equal(identity.episodeYear, 2026);
  assert.deepEqual(calls, [['search', '仙逆', 'tv'], ['details', 'tv', 223911], ['episode', 223911, 1, 152]]);
  // 文件名年份等于首播年时不额外查询分集。
  calls.length = 0;
  const sameYear = await resolveTmdbMatchIdentity({ title: '仙逆', season: 1, episode: 152, year: 2023 }, deps);
  assert.equal(sameYear.key, 'tv:223911');assert.equal(sameYear.episodeYear, undefined);
  assert.deepEqual(calls, [['search', '仙逆', 'tv'], ['details', 'tv', 223911]]);
  // 分集播出年也对不上时，文件名年份仍须被拒绝。
  calls.length = 0;
  const mismatched = await resolveTmdbMatchIdentity({ title: '仙逆', season: 1, episode: 152, year: 2025 }, deps);
  assert.equal(mismatched, null);
  assert.deepEqual(calls, [['search', '仙逆', 'tv'], ['details', 'tv', 223911], ['episode', 223911, 1, 152]]);
});

test('annual show episode air year in the file name matches the first-season catalog', async () => {
  const show = fixtureAnime('仙逆', 2023, 4874577);
  const tmdb = { results: [{ id: 223911, name: '仙逆', first_air_date: '2023-09-25' }],
    details: { id: 223911, name: '仙逆', first_air_date: '2023-09-25',
      seasons: [{ season_number: 1, air_date: '2023-09-25' }] },
    episode: { id: 1, season_number: 1, episode_number: 2, name: '第2集', air_date: '2026-08-02' } };
  const result = await adaptiveFixture('仙逆(2026) S01E02', () => [show], { tmdb });
  assert.equal(result.data.isMatched, true, JSON.stringify(result.data));
  assert.equal(result.data.matches[0].animeId, 4874577);
  assert.equal(result.data.tmdb.key, 'tv:223911');
  assert.equal(result.requests.filter(url => url.includes('/season/1/episode/2')).length, 1);
  assert.ok(result.comments);
});

test('failed match without TMDB identity keeps same-name candidates in follow-up search', async () => {
  const catalog = () => [fixtureAnime('仙逆', 2023, 4874577), fixtureAnime('仙逆', 2025, 718451)];
  const result = await adaptiveFixture('仙逆(2026) S01E02', catalog, {
    env: { TMDB_API_KEY: '', PROXY_URL: '' }, fallbackKeyword: '仙逆' });
  assert.equal(result.data.isMatched, false);
  assert.deepEqual(result.fallback.network.animes.map(anime => anime.animeId).sort(), [4874577, 718451]);
  assert.deepEqual(result.fallback.cached.animes.map(anime => anime.animeId).sort(), [4874577, 718451]);
  assert.deepEqual(result.fallback.otherClient.animes.map(anime => anime.animeId).sort(), [4874577, 718451]);
  assert.equal(result.fallback.episodes.animes.length, 2);
});

test('match endpoint decodes a URL-encoded fileName from Infuse', async () => {
  const tmdb = { results: [{ id: 12, name: '示例', original_name: 'Example', first_air_date: '2024-01-01' }],
    details: { id: 12, name: '示例', original_name: 'Example', first_air_date: '2024-01-01' } };
  const decoded = await adaptiveFixture(encodeURIComponent('Example (2024) - S01E02'), title => title === '示例' ? [fixtureAnime('示例', 2024)] : [], { tmdb });
  assert.equal(decoded.data.isMatched, true, JSON.stringify(decoded.data));
  assert.equal(decoded.data.tmdb.key, 'tv:12');
  assert.deepEqual(decoded.searches, ['Example', '示例']);
});

test('Infuse episode search decodes the title, strips its year and drops same-name works of another year', async () => {
  Globals.init({RATE_LIMIT_MAX_REQUESTS:'0',TOKEN:'87654321',SOURCE_ORDER:'tencent',PLATFORM_ORDER:'tencent',MERGE_SOURCE_PAIRS:'',LOCAL_CACHE_ENABLED:'false',LOCAL_REDIS_URL:'',USE_BANGUMI_DATA:'false',TITLE_MAPPING_TABLE:'',TITLE_MAPPING_TABLE_URL:'',AUTO_MATCH_MAPPING_TABLE:'',AUTO_MATCH_MAPPING_TABLE_URL:'',TMDB_API_KEY:'test-key',BILIBILI_UGC_ENABLED:'false',LOG_LEVEL:'error',MATCH_SEARCH_BUDGET_MS:'0'});
  Globals.animes=[];Globals.episodeIds=[];Globals.episodeNum=10001;Globals.searchCache=new Map();Globals.lastSelectMap=new Map();Globals.queryCacheInitialized=false;
  const source=getSourceByKey('tencent');const saved={search:source.search,handle:source.handleAnimes,fetch:globalThis.fetch};
  const keywords=[];
  const links=prefix=>[1,2].map(i=>({url:`https://v.qq.com/x/cover/${prefix}${i}.html`,title:`【tencent】 第${i}集`}));
  const catalog = title => title==='沧元图' ? [
    {animeId:4283592,bangumiId:'4283592',animeTitle:'沧元图(2023)【动漫】from tencent',source:'tencent',type:'tvseries',startDate:'2023-01-01',episodeCount:2,links:links('cy')},
    {animeId:7882153,bangumiId:'7882153',animeTitle:'沧元图(2020)【电视剧】from tencent',source:'tencent',type:'tvseries',startDate:'2020-01-01',episodeCount:2,links:links('cy2')},
  ] : [];
  source.search=async title=>{keywords.push(title);return [{title}];};
  source.handleAnimes=async(raw,_title,results,details)=>{for(const item of catalog(raw[0].title)){const anime=structuredClone(item);addAnime(anime,details);const {links:_,...dto}=anime;results.push(dto);}};
  globalThis.fetch=async input=>{const url=new URL(input);
    if(url.pathname==='/3/search/tv')return Response.json({results:[{id:229192,name:'沧元图',original_name:'沧元图',first_air_date:'2023-01-01'}]});
    if(url.pathname==='/3/tv/229192')return Response.json({id:229192,name:'沧元图',original_name:'沧元图',first_air_date:'2023-01-01',genres:[{id:16}],seasons:[{season_number:1,air_date:'2023-01-01'}]});
    if(url.pathname.includes('/season/'))return new Response('',{status:404});
    throw new Error('unexpected TMDB request: '+url);
  };
  const request=path=>handleRequest(new Request('http://localhost/87654321/api/v2/'+path),Globals.env,'node','127.0.0.1');
  try{
    const encoded=await(await request('search/episodes?anime='+encodeURIComponent('沧元图 (2023)')+'&episode=2')).json();
    assert.deepEqual(encoded.animes.map(anime=>anime.animeId),[4283592]);
    assert.deepEqual(keywords,['沧元图']);
    const plain=await(await request('search/episodes?anime='+encodeURIComponent('沧元图')+'&episode=2')).json();
    assert.deepEqual(plain.animes.map(anime=>anime.animeId),[4283592]);
    const byId=await(await request('search/episodes?tmdbId=229192&episode=2')).json();
    assert.deepEqual(byId.animes.map(anime=>anime.animeId),[4283592]);
  }finally{source.search=saved.search;source.handleAnimes=saved.handle;globalThis.fetch=saved.fetch;}
});
