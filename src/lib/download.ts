/** Save bytes as a file through the browser's download. */
export const downloadFile = (bytes: number[], fileName: string, type: string) => {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Give the browser time to start reading the file before freeing it.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
