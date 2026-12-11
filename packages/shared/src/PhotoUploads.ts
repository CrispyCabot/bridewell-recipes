import type { PhotoUpload } from './PhotoUpload.js';

export interface PhotoUploads {
  key: string;
  full: PhotoUpload;
  thumb: PhotoUpload;
}
