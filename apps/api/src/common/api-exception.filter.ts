import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { ApiErrorCode, ApiErrorResponse } from '@temp-inbox/shared';
import type { Response } from 'express';
import { ApiException } from './api-exception.js';

// Errors raised by Nest itself: blocked cross-site requests, unknown paths and the rate limit.
const CODES: Partial<Record<number, ApiErrorCode>> = {
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  429: 'TOO_MANY_REQUESTS',
};

/** Turns every error into the one shape the web app understands. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (error instanceof ApiException) {
      response.status(error.getStatus()).json(error.getResponse());
      return;
    }

    if (error instanceof HttpException && error.getStatus() < 500) {
      const code = CODES[error.getStatus()] ?? 'BAD_REQUEST';
      const body: ApiErrorResponse = { error: { code, message: error.message } };
      response.status(error.getStatus()).json(body);
      return;
    }

    // Log only the name and message. Google errors can carry tokens in their request details.
    this.logger.error(error instanceof Error ? `${error.name}: ${error.message}` : 'Unknown error');
    const body: ApiErrorResponse = {
      error: { code: 'INTERNAL', message: 'Something went wrong in the API. Its terminal output has the details.' },
    };
    response.status(500).json(body);
  }
}
