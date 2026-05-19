import { ApiProperty } from '@nestjs/swagger';

/**
 * @dto AttachmentDto
 * @description Task attachment metadata
 */
export class AttachmentDto {
  @ApiProperty({
    example: 'cm4a5t6t7a8c9h0m1e2n3t',
    description: 'Attachment unique identifier',
  })
  id!: string;

  @ApiProperty({
    example: 'design-mockup.pdf',
    description: 'Original file name',
  })
  originalName!: string;

  @ApiProperty({
    example: 'application/pdf',
    description: 'File MIME type',
  })
  mimeType!: string;

  @ApiProperty({
    example: 2457600,
    description: 'File size in bytes',
  })
  sizeBytes!: number;

  @ApiProperty({
    example: '2026-05-19T10:15:00.000Z',
    description: 'Upload timestamp',
  })
  createdAt!: string;
}

/**
 * @dto AttachmentsListResponseDto
 * @description List of task attachments
 */
export class AttachmentsListResponseDto {
  @ApiProperty({
    type: [AttachmentDto],
    description: 'Array of task attachments',
  })
  data!: AttachmentDto[];

  @ApiProperty({
    example: 3,
    description: 'Total number of attachments',
  })
  total!: number;
}

/**
 * @dto DeleteAttachmentResponseDto
 * @description Confirmation of attachment deletion
 */
export class DeleteAttachmentResponseDto {
  @ApiProperty({
    example: 'Anexo excluído com sucesso',
    description: 'Confirmation message',
  })
  message!: string;
}
