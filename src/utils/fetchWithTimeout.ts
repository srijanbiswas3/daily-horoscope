/**
 * Cross-platform fetch wrapper with a clean Promise timeout.
 * Avoids passing AbortSignal into React Native Android's fetch(),
 * which can fail or abort prematurely on certain Hermes/OkHttp builds.
 */
export function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 10000,
  timeoutMessage = 'Request timed out'
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, timeoutMs);

    fetch(url, init)
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}
