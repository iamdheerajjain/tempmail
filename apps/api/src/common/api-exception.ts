import { HttpException } from '@nestjs/common';
import type { ApiErrorCode, ApiErrorResponse } from '@temp-inbox/shared';

export class ApiException extends HttpException {
  constructor(
    status: number,
    readonly code: ApiErrorCode,
    message: string,
  ) {
    const body: ApiErrorResponse = { error: { code, message } };
    super(body, status);
  }
}
