export const imageHosts = ['static.noroff.dev', 'plus.unsplash.com', 'images.unsplash.com'];
export function trustedImage(src: string) {
  try {
    const url = new URL(src);
    return (
      url.protocol === 'https:' &&
      !url.port &&
      !url.username &&
      !url.password &&
      imageHosts.includes(url.hostname)
    );
  } catch {
    return false;
  }
}
