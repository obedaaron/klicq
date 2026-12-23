(()=>{
  const style=document.createElement('style');
  style.textContent=`.klicqq-dialog-backdrop{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:20px;background:#15171388;backdrop-filter:blur(4px)}.klicqq-dialog-card{width:min(100%,460px);padding:24px;border:1px solid #e8e9e3;border-radius:20px;background:#fff;color:#20211e;box-shadow:0 24px 80px #15171333;font:inherit}.klicqq-dialog-card h2{margin:0 0 10px;font-size:21px}.klicqq-dialog-card p{margin:0;color:#6f756c;line-height:1.55;white-space:pre-wrap}.klicqq-dialog-input{display:block;width:100%;box-sizing:border-box;margin-top:18px;padding:12px 14px;border:1px solid #dddfd8;border-radius:12px;font:inherit;color:#20211e;outline:none}.klicqq-dialog-input:focus{border-color:#c8ef4f;box-shadow:0 0 0 3px #d9fa6855}.klicqq-dialog-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:22px}.klicqq-dialog-actions button{min-height:42px;padding:0 17px;border:1px solid #e4e6df;border-radius:12px;background:#fff;color:#20211e;font:inherit;font-weight:650;cursor:pointer}.klicqq-dialog-actions button.primary{border-color:#d9fa68;background:#d9fa68}.klicqq-dialog-actions button.danger{border-color:#20211e;background:#20211e;color:#fff}.klicqq-dialog-actions button:focus-visible{outline:3px solid #879e37;outline-offset:2px}`;
  document.head.append(style);
  let activeResolve=null;
  function show({title='Klicqq',message='',mode='confirm',confirmLabel='Continue',cancelLabel='Cancel',danger=false,value='',placeholder=''}){
    if(activeResolve)activeResolve(null);
    return new Promise(resolve=>{
      activeResolve=resolve;
      const backdrop=document.createElement('div');backdrop.className='klicqq-dialog-backdrop';backdrop.setAttribute('role',mode==='alert'?'alertdialog':'dialog');backdrop.setAttribute('aria-modal','true');
      const finish=result=>{if(!backdrop.isConnected)return;backdrop.remove();document.removeEventListener('keydown',onKey);activeResolve=null;resolve(result)};
      const card=document.createElement('section');card.className='klicqq-dialog-card';
      const heading=document.createElement('h2');heading.textContent=title;const copy=document.createElement('p');copy.textContent=message;card.append(heading,copy);
      let input=null;if(mode==='prompt'){input=document.createElement('input');input.className='klicqq-dialog-input';input.value=value;input.placeholder=placeholder;input.setAttribute('aria-label',title);card.append(input)}
      const actions=document.createElement('div');actions.className='klicqq-dialog-actions';
      if(mode!=='alert'){const cancel=document.createElement('button');cancel.type='button';cancel.textContent=cancelLabel;cancel.onclick=()=>finish(mode==='prompt'?null:false);actions.append(cancel)}
      const accept=document.createElement('button');accept.type='button';accept.className=danger?'danger':'primary';accept.textContent=mode==='alert'?'Got it':confirmLabel;accept.onclick=()=>finish(mode==='prompt'?input.value:true);actions.append(accept);card.append(actions);backdrop.append(card);backdrop.addEventListener('pointerdown',event=>{if(event.target===backdrop&&mode!=='alert')finish(mode==='prompt'?null:false)});document.body.append(backdrop);
      const onKey=event=>{if(event.key==='Escape'&&mode!=='alert'){event.preventDefault();finish(mode==='prompt'?null:false)}else if(event.key==='Enter'&&mode==='prompt'){event.preventDefault();finish(input.value)}};document.addEventListener('keydown',onKey);(input||accept).focus();if(input)input.select();
    });
  }
  window.klicqqDialog={confirm:(message,options={})=>show({message,...options,mode:'confirm'}),prompt:(message,options={})=>show({message,...options,mode:'prompt'}),alert:(message,options={})=>show({message,...options,mode:'alert'})};
})();
