import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

type Tab = { id: number; title: string; active: boolean; loading: boolean };
type State = { tabs: Tab[]; url: string; canGoBack: boolean; canGoForward: boolean; loading: boolean };
declare global { interface Window { browser: { navigate(value: string): void; back(): void; forward(): void; reload(): void; stop(): void; newTab(): void; selectTab(id: number): void; closeTab(id: number): void; onState(callback: (state: State) => void): () => void } } }
function App() {
  const [state, setState] = useState<State>({ tabs: [], url: '', canGoBack: false, canGoForward: false, loading: false });
  const [address, setAddress] = useState('');
  const [editing, setEditing] = useState(false);
  useEffect(() => window.browser.onState(setState), []);
  useEffect(() => { if (!editing) setAddress(state.url); }, [state.url, editing]);
  return <>
    <div className="tabs" role="tablist" aria-label="Tabs">
      {state.tabs.map(tab => <div className={`tab ${tab.active ? 'active' : ''}`} key={tab.id}>
        <button role="tab" aria-selected={tab.active} className="tab-select" onClick={() => { setEditing(false); window.browser.selectTab(tab.id); }} title={tab.title}>{tab.loading ? '◌ ' : ''}{tab.title}</button>
        <button className="tab-close" aria-label={`Close ${tab.title}`} onClick={() => window.browser.closeTab(tab.id)}>×</button>
      </div>)}
      <button className="new-tab" aria-label="New tab" onClick={() => window.browser.newTab()}>+</button>
    </div>
    <header><strong>ar0x<span>.</span></strong><nav aria-label="Browser navigation">
      <button aria-label="Back" disabled={!state.canGoBack} onClick={() => window.browser.back()}>←</button>
      <button aria-label="Forward" disabled={!state.canGoForward} onClick={() => window.browser.forward()}>→</button>
      <button aria-label={state.loading ? 'Stop loading' : 'Reload'} onClick={() => state.loading ? window.browser.stop() : window.browser.reload()}>{state.loading ? '×' : '↻'}</button>
    </nav><form onSubmit={e => { e.preventDefault(); window.browser.navigate(address); (document.activeElement as HTMLElement)?.blur(); }}>
      <input aria-label="Search or enter address" placeholder="Search or enter address" value={address} onChange={e => setAddress(e.target.value)} onFocus={() => setEditing(true)} onBlur={() => setEditing(false)} />
    </form></header>
  </>;
}
createRoot(document.getElementById('root')!).render(<App />);
