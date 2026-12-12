import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ApiParam } from '@nestjs/swagger';
import { Types } from 'mongoose';

export const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
export const OBJECT_ID_DESCRIPTION =
  'MongoDB ObjectId: 24 hexadecimal characters, for example 665f1c2b9d3e4a0012345678';

export function objectIdMessage(field: string): string {
  return `${field} must be a MongoDB ObjectId (24 hexadecimal characters)`;
}

/**
 * Checks the string format before any database access.
 * Mongoose's own isValidObjectId also accepts any 12-character string,
 * so a strict 24-hex pattern is used instead.
 */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<unknown, string> {
  transform(value: unknown): string {
    if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) {
      throw new BadRequestException(objectIdMessage('id'));
    }
    return value.toLowerCase();
  }
}

export function toObjectId(id: string): Types.ObjectId {
  return new Types.ObjectId(id);
}

export const ApiObjectIdParam = (name = 'id') =>
  ApiParam({
    name,
    description: OBJECT_ID_DESCRIPTION,
    schema: { type: 'string', pattern: OBJECT_ID_PATTERN.source },
  });
