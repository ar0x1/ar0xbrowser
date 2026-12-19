import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
type Tab = { id: number; title: string; active: boolean; loading: boolean };
type Site = { url: string; title: string; count: number };
type State = { tabs: Tab[]; url: string; home: boolean; provider: string; bookmarks: Site[]; visits: Site[]; canGoBack: boolean; canGoForward: boolean; loading: boolean };
declare global { interface Window { browser: { navigate(value: string): void; back(): void; forward(): void; reload(): void; stop(): void; newTab(): void; selectTab(id: number): void; closeTab(id: number): void; setProvider(value: string): void; bookmark(): void; removeBookmark(url: string): void; onState(callback: (state: State) => void): () => void } } }
function App() {
  const [state, setState] = useState<State>({ tabs: [], url: '', home: true, provider: 'duckduckgo', bookmarks: [], visits: [], canGoBack: false, canGoForward: false, loading: false });
  const [address, setAddress] = useState(''); const [editing, setEditing] = useState(false); const [query, setQuery] = useState(''); const [settings, setSettings] = useState(false);
  useEffect(() => window.browser.onState(setState), []);
  useEffect(() => { if (!editing) setAddress(state.url); }, [state.url, editing]);
  return <>
    <div className="tabs" role="tablist" aria-label="Tabs">{state.tabs.map(tab => <div className={`tab ${tab.active ? 'active' : ''}`} key={tab.id}>
      <button role="tab" aria-selected={tab.active} className="tab-select" onClick={() => { setEditing(false); window.browser.selectTab(tab.id); }} title={tab.title === 'ar0x:newtab' ? 'New tab' : tab.title}>{tab.loading ? '◌ ' : ''}{tab.title === 'ar0x:newtab' ? 'New tab' : tab.title}</button>
      <button className="tab-close" aria-label={`Close ${tab.title}`} onClick={() => window.browser.closeTab(tab.id)}>×</button></div>)}
      <button className="new-tab" aria-label="New tab" onClick={() => window.browser.newTab()}>+</button></div>
    <header><strong>ar0xium</strong><nav aria-label="Browser navigation">
      <button aria-label="Back" disabled={!state.canGoBack} onClick={() => window.browser.back()}>←</button><button aria-label="Forward" disabled={!state.canGoForward} onClick={() => window.browser.forward()}>→</button>
      <button disabled={state.home} aria-label={state.loading ? 'Stop loading' : 'Reload'} onClick={() => state.loading ? window.browser.stop() : window.browser.reload()}>{state.loading ? '×' : '↻'}</button></nav>
      <form onSubmit={e => { e.preventDefault(); window.browser.navigate(address); (document.activeElement as HTMLElement)?.blur(); }}><input aria-label="Search or enter address" placeholder="Search or enter address" value={address} onChange={e => setAddress(e.target.value)} onFocus={() => setEditing(true)} onBlur={() => setEditing(false)} /></form>
      <button aria-label="Toggle bookmark" disabled={state.home} onClick={() => window.browser.bookmark()}>{state.bookmarks.some(b => b.url === state.url) ? '★' : '☆'}</button>
    </header>
    {state.home && <main className="home"><div className="home-top"><span>YOUR SPACE TO EXPLORE</span><button className="settings-button" onClick={() => setSettings(!settings)}>⚙ Settings</button></div>
      {settings && <section className="settings"><h2>Settings</h2><label>Search provider <select value={state.provider} onChange={e => window.browser.setProvider(e.target.value)}><option value="duckduckgo">DuckDuckGo</option><option value="google">Google</option><option value="bing">Bing</option></select></label><p>Your search is sent to the selected provider.</p><h2>About ar0xium</h2><p>ar0xium 0.1.0 · Independent browser foundation</p></section>}
      <div className="hero"><img src="./ar0x.png" alt="ar0xium emblem" /><h1>ar0xium</h1><p>Browse on your own terms.</p>
        <form className="search" onSubmit={e => { e.preventDefault(); window.browser.navigate(query); setQuery(''); }}><input aria-label="Search the web" placeholder="Search the web or enter a URL" value={query} onChange={e => setQuery(e.target.value)} /><button aria-label="Go">↗</button></form></div>
      <div className="collections"><section><h2>Bookmarks</h2>{state.bookmarks.length ? state.bookmarks.map(site => <div className="site" key={site.url}><button onClick={() => window.browser.navigate(site.url)}>{site.title}</button><button aria-label={`Remove ${site.title}`} onClick={() => window.browser.removeBookmark(site.url)}>×</button></div>) : <p>Save a page with the star in the toolbar.</p>}</section>
        <section><h2>Frequently visited</h2>{state.visits.length ? state.visits.map(site => <div className="site" key={site.url}><button onClick={() => window.browser.navigate(site.url)}>{site.title}</button></div>) : <p>Your frequently visited sites will appear here.</p>}</section></div>
      <footer>ar0xium · Built for the open web</footer></main>}
  </>;
}
createRoot(document.getElementById('root')!).render(<App />);
