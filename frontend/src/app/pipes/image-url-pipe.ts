import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'imageUrl',
  standalone: true
})
export class ImageUrlPipe implements PipeTransform {
  transform(value: string | null | undefined, username?: string): string {
    if (!value || value === '/Uploads/default-avatar.png' || value === 'default-avatar.png') {
      const seed = username || Math.random().toString(36).substring(7);
      return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffdfbf,ffd5dc`;
    }
    // If server-relative path, return as-is
    if (value.startsWith('/')) return value;
    // If absolute URL, return as-is
    if (value.startsWith('http')) return value;
    // Otherwise treat as asset filename
    return `assets/images/${value}`;
  }
}
