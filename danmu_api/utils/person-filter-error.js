import { jsonResponse } from './http-util.js';

// 严格模式下人物屏蔽名单不完整时抛出：调用方不得按部分名单过滤后照常返回弹幕。
export const PERSON_FILTER_INCOMPLETE_CODE = 'PERSON_FILTER_INCOMPLETE';
export const PERSON_FILTER_INCOMPLETE_MESSAGE = '人物屏蔽名单不完整，已拒绝返回未完整过滤的弹幕，请稍后重试';

export class PersonFilterIncompleteError extends Error {
  constructor(message = PERSON_FILTER_INCOMPLETE_MESSAGE) {
    super(message);
    this.name = 'PersonFilterIncompleteError';
    this.code = PERSON_FILTER_INCOMPLETE_CODE;
    this.status = 503;
  }
}

export function isPersonFilterIncompleteError(error) {
  return error instanceof PersonFilterIncompleteError || error?.code === PERSON_FILTER_INCOMPLETE_CODE;
}

export function personFilterIncompleteResponse() {
  return jsonResponse({
    errorCode: 503,
    success: false,
    errorMessage: PERSON_FILTER_INCOMPLETE_MESSAGE,
    code: PERSON_FILTER_INCOMPLETE_CODE,
    count: 0,
    comments: []
  }, 503);
}
