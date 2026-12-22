// Chrome restricts extension management to the debugging pipe. The existing
// WebSocket clients still handle page automation after the extension loads.
export async function loadUnpacked(chrome, path) {
  const [, , , input, output] = chrome.stdio;
  const timeout = setTimeout(() => output.destroy(Error('Extensions.loadUnpacked timed out')), 60000);
  try {
    input.write(JSON.stringify({id: 1, method: 'Extensions.loadUnpacked', params: {path}}) + '\0');
    let buffer = '';
    output.setEncoding('utf8');
    for await (const chunk of output.iterator({destroyOnReturn: false})) {
      const messages = (buffer + chunk).split('\0');
      buffer = messages.pop();
      for (const message of messages) {
        const {id, result, error} = JSON.parse(message);
        if (id !== 1) continue;
        if (error) throw Error(error.message);
        return result.id;
      }
    }
    throw Error('Chrome closed the debugging pipe before loading the extension');
  } finally {
    clearTimeout(timeout);
  }
}
