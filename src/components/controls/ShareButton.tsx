import { useEffect, useState } from 'react';
import Button from '../ui/Button';

const MESSAGE_MS = 2000;

/** Opens the share sheet on phones, and copies the link everywhere else. */
const ShareButton = ({ getHash }: { getHash: () => string }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const share = async () => {
    const url = window.location.href.split('#')[0] + getHash();
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      // Rejects when the share sheet is closed without choosing, which is fine.
      await navigator.share({ title: 'Jungle Grid', url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt('Copy this link to share your beat:', url);
    }
  };

  return (
    <Button onClick={share}>
      <span aria-live='polite'>{copied ? 'Link copied' : 'Share link'}</span>
    </Button>
  );
};

export default ShareButton;
