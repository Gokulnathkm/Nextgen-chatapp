import { ImageUrlPipe } from './image-url-pipe'; // <-- ✅ corrected

describe('ImageUrlPipe', () => {
  let pipe: ImageUrlPipe;

  beforeEach(() => {
    pipe = new ImageUrlPipe();
  });

  it('should return the same value if it starts with http', () => {
    const url = 'http://example.com/image.jpg';
    expect(pipe.transform(url)).toBe(url);
  });

  it('should prepend assets/images/ to local image names', () => {
    const fileName = 'profile.jpg';
    expect(pipe.transform(fileName)).toBe('assets/images/profile.jpg');
  });

  it('should return default image if input is null', () => {
    expect(pipe.transform(null)).toBe('assets/images/default-avatar.png');
  });

  it('should return default image if input is an empty string', () => {
    expect(pipe.transform('')).toBe('assets/images/default-avatar.png');
  });

  it('should handle https URLs as external', () => {
    const url = 'https://cdn.example.com/image.png';
    expect(pipe.transform(url)).toBe(url);
  });
});
