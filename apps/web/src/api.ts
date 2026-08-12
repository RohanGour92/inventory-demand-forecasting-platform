const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
export const authStore = {
  get token(){ return localStorage.getItem('token') || ''; },
  set(token:string){ localStorage.setItem('token',token); },
  clear(){ localStorage.removeItem('token'); }
};
export async function api(path:string, options:RequestInit={}){
  const res=await fetch(`${API}${path}`,{
    ...options,
    headers:{'content-type':'application/json',...(authStore.token?{authorization:`Bearer ${authStore.token}`}:{ }),...(options.headers||{})}
  });
  if(res.status===401){ authStore.clear(); }
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}
