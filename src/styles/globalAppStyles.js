export const GLOBAL_APP_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&display=swap');
  
  :root {
    --bg-body: #020d07;
    --bg-app: linear-gradient(135deg,#020d07 0%,#061409 50%,#020d07 100%);
    --bg-card: #060f0a;
    --bg-header: #060f0acc;
    --bg-input: #0a1f16;
    --border-main: #1e3a2f;
    --border-dim: #0a1f16;
    --text-main: #e2fef0;
    --text-dim: #3d6b52;
    --text-accent: #22c55e;
    --shadow-main: 0 8px 32px #00000066;
    --scrollbar-thumb: #1e3a2f;
  }

  .light-theme {
    --bg-body: #f4fdf8;
    --bg-app: linear-gradient(135deg, #f4fdf8 0%, #e8f5ed 50%, #f4fdf8 100%);
    --bg-card: #ffffff;
    --bg-header: #ffffffcc;
    --bg-input: #ffffff;
    --border-main: #d1e7dd;
    --border-dim: #e9f5ee;
    --text-main: #0a1f16;
    --text-dim: #4b6358;
    --text-accent: #16a34a;
    --shadow-main: 0 8px 32px #0000000a;
    --scrollbar-thumb: #d1e7dd;
  }

  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  html,body,#root{min-height:100vh}
  body{font-family:'Outfit',sans-serif;background:var(--bg-body);color:var(--text-main);transition:background .3s, color .3s}

  @keyframes floatUp  {from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}
  @keyframes fadeIn   {from{opacity:0}to{opacity:1}}
  @keyframes fadeUp   {from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
  @keyframes shimmer  {0%{background-position:-200% center}100%{background-position:200% center}}
  @keyframes spin     {to{transform:rotate(360deg)}}
  @keyframes pulse-dot{0%,100%{box-shadow:0 0 0 0 #22c55e44}50%{box-shadow:0 0 0 6px transparent}}
  @keyframes pulse-ring{0%{transform:scale(1);opacity:.6}100%{transform:scale(1.9);opacity:0}}
  @keyframes wsblink  {0%,100%{opacity:1}50%{opacity:.25}}
  @keyframes live-ping{0%{transform:scale(1);opacity:.55}100%{transform:scale(1.85);opacity:0}}

  ::-webkit-scrollbar{width:5px;height:5px}
  ::-webkit-scrollbar-track{background:transparent}
  ::-webkit-scrollbar-thumb{background:var(--scrollbar-thumb);border-radius:3px}

  .inp{
    width:100%;padding:12px 16px 12px 44px;
    border-radius:12px;border:1.5px solid var(--border-main);
    background:var(--bg-input);color:var(--text-main);
    font-size:14px;font-family:'Outfit',sans-serif;outline:none;
    transition:border-color .2s,box-shadow .2s, background .3s;
  }
  .inp::placeholder{color:var(--text-dim)}
  .inp:focus{border-color:var(--text-accent);box-shadow:0 0 0 3px #22c55e22}
  .inp:-webkit-autofill{-webkit-box-shadow:0 0 0 100px var(--bg-input) inset;-webkit-text-fill-color:var(--text-main)}

  .submit-btn{
    width:100%;padding:13px;border-radius:12px;border:none;
    background:linear-gradient(135deg,#22c55e,#16a34a);
    color:white;font-weight:800;font-size:15px;
    font-family:'Outfit',sans-serif;cursor:pointer;
    letter-spacing:.04em;position:relative;overflow:hidden;
    transition:transform .15s,box-shadow .15s;
  }
  .submit-btn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 8px 24px #22c55e55}
  .submit-btn:disabled{background:var(--border-main);color:var(--text-dim);cursor:not-allowed;transform:none}
  .submit-btn::after{
    content:'';position:absolute;inset:0;
    background:linear-gradient(90deg,transparent,#ffffff22,transparent);
    background-size:200% 100%;animation:shimmer 2.5s infinite;
  }
  .tab-btn{flex:1;padding:10px;border:none;background:transparent;
    font-family:'Outfit',sans-serif;font-size:13px;font-weight:700;
    cursor:pointer;border-radius:10px;transition:all .2s}
  .tab-btn.active{background:var(--text-accent);color:white;box-shadow:0 4px 14px #22c55e44}
  .tab-btn.inactive{color:var(--text-dim)}
  .sidebar-item{
    display:flex;align-items:center;gap:12px;padding:11px 16px;border-radius:12px;
    cursor:pointer;transition:all .18s;font-size:14px;font-weight:600;color:var(--text-dim);
    border:1px solid transparent;
  }
  .sidebar-item:hover{background:var(--bg-input);color:var(--text-accent)}
  .sidebar-item.active{background:linear-gradient(135deg,#22c55e18,#16a34a0c);color:var(--text-accent);border-color:#22c55e22}
  .data-row{border-bottom:1px solid var(--border-dim);transition:background .15s}
  .data-row:hover{background:var(--bg-header)}
  .action-btn{padding:6px 14px;border-radius:8px;border:1px solid;
    font-family:'Outfit',sans-serif;font-size:12px;font-weight:700;cursor:pointer;transition:all .15s}
  .place-card{background:var(--bg-card);border-radius:16px;padding:14px 16px;transition:all .2s}
  .place-card:hover:not([data-booked="true"]){transform:translateY(-2px)}
  input[type=date]::-webkit-calendar-picker-indicator{filter:invert(.4)}
  select option{background:var(--bg-input);color:var(--text-main)}
  .live-feed-dot{position:relative;width:8px;height:8px;border-radius:50%;background:#22c55e;flex-shrink:0;box-shadow:0 0 8px #22c55e88}
  .live-feed-dot::after{content:'';position:absolute;inset:-2px;border-radius:50%;border:2px solid #22c55e;animation:live-ping 2s ease-out infinite;opacity:0}

  .admin-panel-container { min-height: 100vh; background: var(--bg-app); font-family: 'Outfit', sans-serif; display: flex; overflow: hidden; transition: background .3s; }
  .admin-sidebar { height: 100vh; background: var(--bg-card); border-right: 1px solid var(--border-main); display: flex; flex-direction: column; transition: transform .25s ease, width .25s ease, background .3s; overflow: hidden; flex-shrink: 0; z-index: 100; }
  .admin-sidebar.open { width: 212px; }
  .admin-sidebar.closed { width: 62px; }
  .admin-main { flex: 1; display: flex; flex-direction: column; overflow: hidden; position: relative; }
  .admin-header { padding: 12px 20px; border-bottom: 1px solid var(--border-dim); display: flex; align-items: center; justify-content: space-between; background: var(--bg-header); backdrop-filter: blur(10px); position: sticky; top: 0; z-index: 50; transition: background .3s; }
  .mobile-menu-btn { display: none; background: transparent; border: none; color: var(--text-main); font-size: 20px; cursor: pointer; margin-right: 10px; }
  .admin-overlay { display: none; }
  .admin-header-right { display: flex; align-items: center; gap: 9px; }

  @media (max-width: 768px) {
    .mobile-menu-btn { display: block; }
    .admin-sidebar { position: fixed; top: 0; left: 0; height: 100vh; z-index: 100; width: 240px; transform: translateX(-100%); }
    .admin-sidebar.open { transform: translateX(0); width: 240px; }
    .admin-sidebar.closed { transform: translateX(-100%); width: 240px; }
    .admin-overlay.open { display: block; position: fixed; inset: 0; background: rgba(0,0,0,0.5); backdrop-filter: blur(3px); z-index: 90; }
    .admin-header { padding: 12px 15px; }
    .admin-header-right { gap: 5px; }
    .admin-profile-badge { display: none !important; }
  }
`;
