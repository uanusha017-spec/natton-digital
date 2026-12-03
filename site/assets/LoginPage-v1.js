import{firebasePublic as _ndPub}from"./nd-firebase.js";import{r as h,j as e,v as O}from"./index-DP5kDbpI.js";import{S as ShieldCheck}from"./shield-check-B1RD1tu8.js";import{C as Clock}from"./clock-DoFUgBac.js";import{E as Eye}from"./eye-D5dZ60xs.js";import{L as LoaderCircle}from"./loader-circle-Bc5iVjpm.js";import{C as CircleCheck}from"./circle-check-BqFXE5Vj.js";

const EyeOff=O("eye-off",[["path",{d:"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",key:"ct8e1f"}],["path",{d:"M14.084 14.158a3 3 0 0 1-4.242-4.242",key:"151rxh"}],["path",{d:"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",key:"13bj9a"}],["path",{d:"m2 2 20 20",key:"1ooab8"}]]);
const ArrowRight=O("arrow-right",[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"m12 5 7 7-7 7",key:"xquz4c"}]]);
const LogOutIcon=O("log-out",[["path",{d:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",key:"1uf3rs"}],["polyline",{points:"16 17 21 12 16 7",key:"1gabdz"}],["line",{x1:"21",x2:"9",y1:"12",y2:"12",key:"1uyos4"}]]);
const CopyIcon=O("copy",[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]]);

export default function LoginPage(){
  const[mode,setMode]=h.useState("login");
  const[loading,setLoading]=h.useState(true);
  const[busy,setBusy]=h.useState(false);
  const[account,setAccount]=h.useState(null);
  const[err,setErr]=h.useState("");
  const[info,setInfo]=h.useState("");
  const[identifier,setIdentifier]=h.useState("");
  const[password,setPassword]=h.useState("");
  const[showPw,setShowPw]=h.useState(false);
  const[editName,setEditName]=h.useState("");
  const[editUser,setEditUser]=h.useState("");
  const[newPw,setNewPw]=h.useState("");
  const[showNewPw,setShowNewPw]=h.useState(false);
  const[copied,setCopied]=h.useState(false);

  h.useEffect(()=>{
    let alive=true;
    _ndPub.getAccountSession().then(res=>{
      if(!alive)return;
      setAccount(res.account||null);
      if(res.account){
        setEditName(res.account.displayName||"");
        setEditUser(res.account.username||"");
      }
    }).catch(ex=>{
      if(alive)setErr(ex?.message||"Unable to check session.");
    }).finally(()=>{
      if(alive)setLoading(false);
    });
    return()=>{alive=false;};
  },[]);

  function switchMode(nextMode){
    setMode(nextMode);
    setErr("");
    setInfo("");
    setPassword("");
  }

  async function handleSignIn(ev){
    ev.preventDefault();
    setBusy(true);
    setErr("");
    setInfo("");
    try{
      const acc=await _ndPub.signInWithUsernameOrEmailPassword({identifier,password});
      setAccount(acc);
      setEditName(acc.displayName||"");
      setEditUser(acc.username||"");
      setPassword("");
      setInfo("Signed in successfully.");
    }catch(ex){
      setErr(ex?.message||"Unable to sign in.");
    }finally{
      setBusy(false);
    }
  }

  async function handleForgot(ev){
    ev.preventDefault();
    setBusy(true);
    setErr("");
    setInfo("");
    try{
      const res=await _ndPub.sendPasswordResetForIdentifier(identifier);
      setInfo(res.message);
      setMode("login");
    }catch(ex){
      setErr(ex?.message||"Could not send reset email.");
    }finally{
      setBusy(false);
    }
  }

  async function handleGoogle(){
    setBusy(true);
    setErr("");
    setInfo("");
    try{
      const acc=await _ndPub.signInMemberWithGoogle();
      setAccount(acc);
      setEditName(acc.displayName||"");
      setEditUser(acc.username||"");
      setInfo("Signed in with Google.");
    }catch(ex){
      setErr(ex?.message||"Google sign-in failed.");
    }finally{
      setBusy(false);
    }
  }

  async function handleSaveProfile(ev){
    ev.preventDefault();
    setBusy(true);
    setErr("");
    setInfo("");
    try{
      const acc=await _ndPub.updateMemberProfile({displayName:editName,username:editUser||undefined});
      setAccount(acc);
      setEditName(acc.displayName||"");
      setEditUser(acc.username||"");
      setInfo("Profile saved permanently across all your devices.");
    }catch(ex){
      setErr(ex?.message||"Could not update profile.");
    }finally{
      setBusy(false);
    }
  }

  async function handleUpdatePassword(ev){
    ev.preventDefault();
    setBusy(true);
    setErr("");
    setInfo("");
    try{
      const res=await _ndPub.setAccountPassword(newPw);
      setNewPw("");
      setInfo(res.message||"Password updated successfully.");
    }catch(ex){
      setErr(ex?.message||"Could not update password.");
    }finally{
      setBusy(false);
    }
  }

  async function handleSignOut(){
    setBusy(true);
    setErr("");
    setInfo("");
    try{
      await _ndPub.signOutReader();
      setAccount(null);
      setPassword("");
      setInfo("You have been signed out.");
    }catch(ex){
      setErr(ex?.message||"Could not sign out.");
    }finally{
      setBusy(false);
    }
  }

  return e.jsx("div",{className:"nd-admin",children:
    loading?e.jsxs("div",{className:"nd-admin nd-startup",children:[
      e.jsx("img",{className:"nd-brand-logo",src:"/logo-dark.png",alt:"Natton Digital",width:"500",height:"120"}),
      e.jsx("p",{children:"Checking your account…"}),
      e.jsx(LoaderCircle,{size:22,className:"nd-spin"})
    ]}):
    e.jsxs("div",{className:"nd-login",children:[
      e.jsxs("aside",{className:"nd-login-brand",children:[
        e.jsx("a",{href:"/",className:"nd-brand",children:
          e.jsxs("span",{children:[
            e.jsx("img",{className:"nd-brand-logo",src:"/logo-dark.png",alt:"Natton Digital",width:"500",height:"120"}),
            e.jsx("small",{children:"MEMBER & TEAM ACCESS"})
          ]})
        }),
        e.jsxs("div",{children:[
          e.jsx("span",{className:"nd-eyebrow",children:"ONE ACCOUNT ACROSS DEVICES"}),
          e.jsxs("h1",{children:["Sign in once.",e.jsx("br",{}),e.jsx("em",{children:"Stay connected."})]}),
          e.jsx("p",{children:"Sign in with your username or email address and password to access your Natton Digital workspace and saved data across all devices."}),
          e.jsxs("div",{className:"nd-login-pills",children:[
            e.jsxs("span",{children:[e.jsx(ShieldCheck,{size:15}),"Permanent cloud profile"]}),
            e.jsxs("span",{children:[e.jsx(Clock,{size:15}),"Syncs across devices"]})
          ]})
        ]}),
        e.jsx("small",{children:"Natton Digital · Sign in"})
      ]}),
      e.jsx("main",{className:"nd-login-main",children:
        e.jsxs("div",{className:"nd-login-card",style:{maxWidth:"430px"},children:[
          e.jsx("span",{className:"nd-eyebrow",children:account?"YOUR ACCOUNT":"ACCOUNT ACCESS"}),
          e.jsx("h2",{children:
            account?(account.displayName||account.username||"Welcome back"):
            mode==="forgot"?"Reset your password":"Sign in"
          }),
          e.jsx("p",{children:
            account?(account.username?`Signed in as @${account.username} (${account.email})`:`Signed in as ${account.email}`):
            mode==="forgot"?"Enter your username or email address to receive a password reset link.":
            "Sign in with your username or email address and password."
          }),
          err&&e.jsx("div",{className:"nd-error",role:"alert",children:e.jsx("p",{style:{margin:0},children:err})}),
          info&&e.jsx("p",{className:"nd-info",role:"status",children:info}),

          account?e.jsxs("div",{style:{display:"grid",gap:"14px"},children:[
            e.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",padding:"10px 12px",borderRadius:"8px",background:"#eaf8f2",border:"1px solid #cbeedd",color:"#17785f",fontSize:"11px",fontWeight:600},children:[
              e.jsxs("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px"},children:[
                e.jsx(CircleCheck,{size:15}),
                "Account active"
              ]}),
              account.isAdmin&&e.jsx("span",{className:"nd-badge nd-badge-published",children:account.adminRole||"Admin"})
            ]}),

            e.jsxs("form",{"data-skip-global-lead-sync":"true",onSubmit:handleSaveProfile,style:{display:"grid",gap:"6px",borderTop:"1px solid #eef1f7",paddingTop:"12px"},children:[
              e.jsx("label",{htmlFor:"nd-prof-name",children:"Display name"}),
              e.jsx("input",{id:"nd-prof-name",type:"text",maxLength:120,required:true,value:editName,onChange:ev=>setEditName(ev.target.value)}),
              !account.username&&e.jsxs(e.Fragment,{children:[
                e.jsx("label",{htmlFor:"nd-prof-user",children:"Choose a username (optional, enables username login)"}),
                e.jsx("input",{id:"nd-prof-user",type:"text",minLength:3,maxLength:40,pattern:"[a-zA-Z0-9_.\\-]{3,40}",placeholder:"e.g. alex.morgan",value:editUser,onChange:ev=>setEditUser(ev.target.value)})
              ]}),
              e.jsx("button",{type:"submit",className:"nd-button",disabled:busy,style:{marginTop:"8px"},children:busy?"Saving…":"Save profile"})
            ]}),

            e.jsxs("form",{"data-skip-global-lead-sync":"true",onSubmit:handleUpdatePassword,style:{display:"grid",gap:"6px",borderTop:"1px solid #eef1f7",paddingTop:"12px"},children:[
              e.jsx("label",{htmlFor:"nd-prof-pw",children:"Set or update sign-in password"}),
              e.jsxs("div",{className:"nd-password",children:[
                e.jsx("input",{id:"nd-prof-pw",type:showNewPw?"text":"password",minLength:8,required:true,autoComplete:"new-password",placeholder:"Minimum 8 characters",value:newPw,onChange:ev=>setNewPw(ev.target.value)}),
                e.jsx("button",{type:"button","aria-label":showNewPw?"Hide password":"Show password",onClick:()=>setShowNewPw(p=>!p),children:showNewPw?e.jsx(EyeOff,{size:16}):e.jsx(Eye,{size:16})})
              ]}),
              e.jsx("button",{type:"submit",className:"nd-button",disabled:busy,style:{marginTop:"8px"},children:busy?"Updating…":"Save password"})
            ]}),

            e.jsxs("div",{style:{padding:"10px 12px",borderRadius:"8px",background:"#f7f9fc",border:"1px solid #e7ecf4",fontSize:"10px",color:"#596b87"},children:[
              e.jsx("div",{style:{fontWeight:600,marginBottom:"4px"},children:"Your Account ID (for staff team invites):"}),
              e.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px"},children:[
                e.jsx("code",{style:{wordBreak:"break-all"},children:account.uid}),
                e.jsxs("button",{type:"button",className:"nd-button",style:{minHeight:"28px",padding:"4px 8px"},onClick:()=>{navigator.clipboard?.writeText(account.uid);setCopied(true);setTimeout(()=>setCopied(false),2000);},children:[
                  e.jsx(CopyIcon,{size:12}),copied?"Copied":"Copy"
                ]})
              ]})
            ]}),

            e.jsxs("div",{style:{display:"grid",gap:"8px",marginTop:"4px"},children:[
              account.isAdmin&&e.jsxs("a",{href:"/admin/dashboard",className:"nd-button nd-primary",style:{justifyContent:"center",minHeight:"40px"},children:[
                "Open Admin Console",e.jsx(ArrowRight,{size:15})
              ]}),
              e.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"8px"},children:[
                e.jsx("a",{href:"/blog",className:"nd-button",style:{justifyContent:"center"},children:"Read Journal"}),
                e.jsx("a",{href:"/free-tools",className:"nd-button",style:{justifyContent:"center"},children:"Free Growth Tools"})
              ]}),
              e.jsxs("button",{type:"button",className:"nd-button",disabled:busy,onClick:handleSignOut,style:{justifyContent:"center"},children:[
                e.jsx(LogOutIcon,{size:14}),"Sign out"
              ]})
            ]})
          ]}):
          e.jsxs(e.Fragment,{children:[
            mode==="login"&&e.jsxs("form",{id:"nd-public-login","data-skip-global-lead-sync":"true",onSubmit:handleSignIn,children:[
              e.jsx("label",{htmlFor:"nd-login-id",children:"Username or email"}),
              e.jsx("input",{id:"nd-login-id",type:"text",required:true,autoComplete:"username",placeholder:"username or email",value:identifier,onChange:ev=>setIdentifier(ev.target.value)}),
              e.jsx("label",{htmlFor:"nd-login-pw",children:"Password"}),
              e.jsxs("div",{className:"nd-password",children:[
                e.jsx("input",{id:"nd-login-pw",type:showPw?"text":"password",required:true,autoComplete:"current-password",placeholder:"Enter your password",value:password,onChange:ev=>setPassword(ev.target.value)}),
                e.jsx("button",{type:"button","aria-label":showPw?"Hide password":"Show password",onClick:()=>setShowPw(p=>!p),children:showPw?e.jsx(EyeOff,{size:16}):e.jsx(Eye,{size:16})})
              ]}),
              e.jsx("button",{type:"button",className:"nd-link nd-forgot",onClick:()=>switchMode("forgot"),children:"Forgot password?"}),
              e.jsxs("button",{type:"submit",className:"nd-button nd-primary nd-login-submit",disabled:busy,children:[
                busy?e.jsx(LoaderCircle,{size:17,className:"nd-spin"}):e.jsxs(e.Fragment,{children:["Sign in",e.jsx(ArrowRight,{size:16})]})
              ]})
            ]}),

            mode==="forgot"&&e.jsxs("form",{id:"nd-public-forgot","data-skip-global-lead-sync":"true",onSubmit:handleForgot,children:[
              e.jsx("label",{htmlFor:"nd-reset-id",children:"Username or email"}),
              e.jsx("input",{id:"nd-reset-id",type:"text",required:true,placeholder:"username or email",value:identifier,onChange:ev=>setIdentifier(ev.target.value)}),
              e.jsxs("button",{type:"submit",className:"nd-button nd-primary nd-login-submit",disabled:busy,children:[
                busy?e.jsx(LoaderCircle,{size:17,className:"nd-spin"}):"Send password reset email"
              ]}),
              e.jsx("button",{type:"button",className:"nd-link",style:{marginTop:"12px"},onClick:()=>switchMode("login"),children:"Back to sign in"})
            ]}),

            mode!=="forgot"&&e.jsxs("div",{style:{display:"grid",gap:"10px",marginTop:"16px"},children:[
              e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"10px",color:"#8895ad",fontSize:"10px"},children:[
                e.jsx("span",{style:{flex:1,height:"1px",background:"#e6ebf4"}}),
                e.jsx("span",{children:"OR"}),
                e.jsx("span",{style:{flex:1,height:"1px",background:"#e6ebf4"}})
              ]}),
              e.jsx("button",{type:"button",className:"nd-button",style:{width:"100%",minHeight:"40px",justifyContent:"center"},disabled:busy,onClick:handleGoogle,children:
                busy?"Connecting…":"Continue with Google"
              })
            ]})
          ]}),

          e.jsxs("p",{className:"nd-login-note",children:[
            e.jsx(ShieldCheck,{size:13}),"Accounts & data persist permanently in Cloud Firestore across all your devices."
          ]}),
          e.jsxs("div",{style:{display:"flex",justifyContent:"space-between",gap:"12px",flexWrap:"wrap"},children:[
            e.jsx("a",{className:"nd-link",href:"/",children:"← Return to website"}),
            e.jsx("a",{className:"nd-link",href:"/admin/login",children:"Staff Admin Console →"})
          ]})
        ]})
      })
    ]})
  });
}
