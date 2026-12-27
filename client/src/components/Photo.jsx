import { useEffect, useState } from 'react';
import { fetchPhoto } from '../api';

// A chat photo. Click it to see it full size.
export default function Photo({ path, tokenKey, className = 'chatimg' }) {
  const [src, setSrc] = useState('');
  const [bad, setBad] = useState(false);
  useEffect(() => {
    let url;
    fetchPhoto(path, tokenKey).then((u) => { url = u; setSrc(u); }).catch(() => setBad(true));
    return () => url && URL.revokeObjectURL(url);
  }, [path, tokenKey]);
  if (bad) return <span className="muted">Photo not available</span>;
  if (!src) return <span className={className + ' loading'} />;
  return <a href={src} target="_blank" rel="noreferrer"><img className={className} src={src} alt="Shared in chat" /></a>;
}
