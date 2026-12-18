const LinkIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 13a4 4 0 0 0 6 .4l4-4a4 4 0 0 0-5.7-5.7l-2.2 2.2"/><path d="M14 11a4 4 0 0 0-6-.4l-4 4a4 4 0 0 0 5.7 5.7l2.2-2.2"/></svg>;
/** The owner's link-management dialog. The map stays private until publication. */
export default function ShareDialog() {
  return (
    <div id="share" className="ov" hidden>
      <div className="modal share-modal" role="dialog" aria-modal="true" aria-labelledby="shT" aria-describedby="shDesc">
        <div className="ph"><div className="share-heading"><span className="share-icon"><LinkIcon /></span><div><h2 id="shT">Share map</h2><p id="shMapTitle" className="share-map-title"></p></div></div><button className="x" id="shX" aria-label="Close sharing">×</button></div>
        <p className="sub" id="shDesc">Share an interactive, read-only copy. Recipients do not need an account.</p>
        <p className="shpill" id="shPill" hidden></p>
        <div id="shBusy" className="shbusy" role="status" aria-live="polite" hidden><div className="spin"></div><span id="shBusyT"></span></div>
        <div id="shNo" hidden><p className="shmsg err" id="shNoT" role="alert"></p><div className="row"><button className="btn" id="shRetry">Retry</button></div></div>
        <div id="shOff" hidden>
          <div className="share-access"><span className="access-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></svg></span><div><b>Private map</b><p>Only you can access it until you publish a link.</p></div></div>
          <p className="note">Anyone with the link can view the published snapshot, including its concept photos. Reference layers are excluded. Future edits stay private until you update the shared map.</p>
          <p className="shmsg" id="shRevoked" hidden>The previous link is inactive.</p>
          <div className="row"><button className="btn pri" id="shCreate"><LinkIcon /> Create share link</button></div>
        </div>
        <div id="shOn" hidden>
          <div className="share-access"><span className="access-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg></span><div><b>Anyone with the link</b><p>View and explore · No editing</p></div><span className="access-role">Viewer</span></div>
          <label className="f" htmlFor="shUrl">Share link</label>
          <div className="shurl"><input id="shUrl" readOnly aria-label="Share link" spellCheck={false} autoComplete="off" /><button className="btn pri" id="shCopy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span id="shCopyLabel">Copy link</span></button></div>
          <div className="share-copy-tools"><button className="link" id="shSelect">Select full link</button><span id="shCopyFeedback" role="status" aria-live="polite"></span></div>
          <p className="share-warning" id="shAddressWarning" role="status" hidden></p>
          <p className="shstate" id="shState"></p>
          <div className="row"><a className="btn" id="shOpen" target="_blank" rel="noopener noreferrer">Open as visitor <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg></a><button className="btn" id="shUpdate">Update shared map</button></div>
          <div className="shfoot"><button className="btn" id="shNew" title="Replace this link and invalidate the old one">Replace link</button><button className="btn danger" id="shRevoke">Turn off link</button></div>
          <p className="note">Forwarded links work for anyone who receives them. Turn off or replace a link to stop new visits; recipients may retain copies they already opened.</p>
        </div>
        <p className="shmsg err" id="shErr" role="alert" hidden></p>
      </div>
    </div>
  );
}
