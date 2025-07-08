declare module "formidable" {
  import type * as http from "http";

  export interface File {
    filepath: string;
    originalFilename?: string;
    mimetype?: string;
    size?: number;
    [key: string]: any;
  }

  export interface Files {
    [key: string]: File | File[] | undefined;
  }

  export interface Fields {
    [key: string]: string | string[] | undefined;
  }

  export interface IncomingFormOptions {
    multiples?: boolean;
    uploadDir?: string;
    keepExtensions?: boolean;
    maxFileSize?: number;
  }

  export interface IncomingForm {
    parse(
      req: http.IncomingMessage,
      callback: (err: any, fields: Fields, files: Files) => void
    ): void;
  }

  export function formidable(options?: IncomingFormOptions): IncomingForm;
}
