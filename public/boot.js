if(location.protocol==='file:'){
 const preview=new URL('../离线预览.html',location.href)
 preview.hash=location.hash
 location.replace(preview.href)
}else{
 import('./app.js').catch(()=>{
  document.querySelector('#entry').textContent='主页加载失败，请重新启动「启动主页.cmd」或打开「离线预览.html」。'
 })
}
