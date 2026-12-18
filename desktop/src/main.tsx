import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

type State = { url: string; canGoBack: boolean; canGoForward: boolean; loading: boolean };
declare global { interface Window { browser: { navigate(value: string): void; back(): void; forward(): void; reload(): void; onState(callback: (state: State) => void): () => void } } }
function App() {
  const [state, setState] = useState<State>({ url: '', canGoBack: false, canGoForward: false, loading: false });
  const [address, setAddress] = useState('');
  const [editing, setEditing] = useState(false);
  useEffect(() => window.browser.onState(setState), []);
  useEffect(() => { if (!editing) setAddress(state.url); }, [state.url, editing]);
  return <header><strong>ar0x<span>.</span></strong><nav aria-label="Browser navigation">
    <button aria-label="Back" disabled={!state.canGoBack} onClick={() => window.browser.back()}>←</button>
    <button aria-label="Forward" disabled={!state.canGoForward} onClick={() => window.browser.forward()}>→</button>
    <button aria-label="Reload" onClick={() => window.browser.reload()}>{state.loading ? '◌' : '↻'}</button>
  </nav><form onSubmit={e => { e.preventDefault(); window.browser.navigate(address); (document.activeElement as HTMLElement)?.blur(); }}>
    <input aria-label="Search or enter address" placeholder="Search or enter address" value={address} onChange={e => setAddress(e.target.value)} onFocus={() => setEditing(true)} onBlur={() => setEditing(false)} />
  </form></header>;
}
createRoot(document.getElementById('root')!).render(<App />);
