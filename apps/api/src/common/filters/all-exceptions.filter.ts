import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response, Request } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'An unexpected internal error occurred';
    let details: unknown[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const anyRes = res as Record<string, unknown>;
        message = (anyRes.message as string) || message;
        code = (anyRes.error as string) || (anyRes.code as string) || code;
        if (Array.isArray(anyRes.message)) {
          details = anyRes.message;
          message = 'Validation failed';
          code = 'VALIDATION_ERROR';
        }
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      if (exception.name === 'BookingCollisionError') {
        status = HttpStatus.CONFLICT;
        code = 'BOOKING_COLLISION';
      } else if (exception.name === 'ConcurrencyConflictError') {
        status = HttpStatus.CONFLICT;
        code = 'VERSION_CONFLICT';
      }
    }

    const requestId = (request.headers['x-request-id'] as string) || `req_${Date.now()}`;

    response.status(status).json({
      error: {
        code,
        message,
        requestId,
        details,
        path: request.url,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

