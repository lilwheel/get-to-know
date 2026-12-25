// ==========================================================
// Loading data files
// Fetches one JSON file, with a plain, specific message if it can't.
// ==========================================================

// Fetch one JSON file and return its contents, with a clear error if it fails.
export async function loadJsonFile(url) {
  let response;
  try {
    // 'no-cache' asks the server whether the file changed (cheap when it hasn't),
    // so an updated question bank shows up straight after a release.
    response = await fetch(url, { cache: 'no-cache' });
  } catch {
    // fetch itself fails when offline, or when the page is opened as a file.
    throw new Error(`Couldn't load ${url}. Check your connection, or open the app through a web server.`);
  }
  if (!response.ok) {
    throw new Error(`Couldn't load ${url}. Check that the file exists.`);
  }
  try {
    return await response.json();
  } catch {
    throw new Error(`Couldn't read ${url}. Check that it is valid JSON.`);
  }
}
