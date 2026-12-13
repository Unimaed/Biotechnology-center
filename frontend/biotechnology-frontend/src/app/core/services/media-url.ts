import { environment } from '../../../environments/environment';

const BACKEND_ORIGIN = environment.apiUrl.replace(/\/api\/?$/, '');

export function resolveMediaUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  if (path.startsWith('/uploads/')) {
    return `${BACKEND_ORIGIN}${path}`;
  }
  return path;
}
