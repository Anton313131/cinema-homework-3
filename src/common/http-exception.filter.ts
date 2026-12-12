import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const statusCode = exception.getStatus();
    const body = exception.getResponse();
    const message =
      typeof body === 'string'
        ? body
        : 'message' in body
          ? body.message
          : exception.message;

    http.getResponse<Response>().status(statusCode).json({
      statusCode,
      message,
      path: http.getRequest<Request>().originalUrl,
    });
  }
}
