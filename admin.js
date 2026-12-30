
const KEY = 'saanvi_products_custom';
let selectedProductImage = '';

function getProducts(){
 try {
  return JSON.parse(localStorage.getItem(KEY)) || window.SAANVI_PRODUCTS || [];
 } catch(e) { return window.SAANVI_PRODUCTS || []; }
}

function putProducts(products){
 localStorage.setItem(KEY, JSON.stringify(products));
}

function adminLogin(){
 if(!document.getElementById('adminEmail').value ||
 !document.getElementById('adminPassword').value){
  alert('Enter email and password');
  return;
 }
 sessionStorage.setItem('saanvi_admin_preview','1');
 loadAdmin();
}

function loadAdmin(){
 document.getElementById('loginPanel').hidden=true;
 document.getElementById('dashboard').hidden=false;
 renderAdmin();
}

function adminLogout(){
 sessionStorage.removeItem('saanvi_admin_preview');
 location.reload();
}

function showAdminTab(id,button){
 const tabs={overview:'overview',products:'productsTab',orders:'ordersTab'};
 Object.values(tabs).forEach(x=>{
  document.getElementById(x).hidden=true;
 });
 document.getElementById(tabs[id]).hidden=false;
 document.querySelectorAll('.admin-tabs button').forEach(x=>x.classList.remove('active'));
 if(button) button.classList.add('active');
}

function escapeHtml(value){
 return String(value??'').replace(/[&<>"']/g,c=>({
 '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
 }[c]));
}

function renderAdmin(){
 const products=getProducts();
 const orders=JSON.parse(localStorage.getItem('saanvi_order_enquiries')||'[]');

 document.getElementById('statProducts').textContent=products.length;
 document.getElementById('statOrders').textContent=orders.length;
 document.getElementById('statRevenue').textContent='₹'+orders.reduce((s,x)=>s+Number(x.total||0),0);

 document.getElementById('adminProducts').innerHTML=products.map(p=>`
 <tr>
 <td>${p.image?`<img src="${p.image}" style="width:55px;height:55px;object-fit:cover;border-radius:6px">`:(p.emoji||'🛍️')}</td>
 <td>${escapeHtml(p.name)}</td>
 <td>${escapeHtml(p.category)}</td>
 <td>₹${Number(p.price).toLocaleString('en-IN')}</td>
 <td>
 <button onclick="editProduct(${p.id})">Edit</button>
 <button onclick="deleteProduct(${p.id})">Delete</button>
 </td>
 </tr>`).join('') || '<tr><td colspan="5">No products found</td></tr>';

 document.getElementById('adminOrders').innerHTML=orders.length
 ? orders.map(o=>`<p>${escapeHtml(o.name)} - ₹${o.total}</p>`).join('')
 : '<p>No orders found.</p>';
}

function compressImage(file){
 return new Promise((resolve,reject)=>{
  if(!file.type.startsWith('image/')) return reject(Error('Select an image'));
  const reader=new FileReader();
  reader.onload=()=>{
   const img=new Image();
   img.onload=()=>{
    const max=900;
    const scale=Math.min(1,max/Math.max(img.width,img.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(img.width*scale);
    canvas.height=Math.round(img.height*scale);
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    resolve(canvas.toDataURL('image/jpeg',0.7));
   };
   img.onerror=()=>reject(Error('Invalid image'));
   img.src=reader.result;
  };
  reader.onerror=()=>reject(Error('Image could not be read'));
  reader.readAsDataURL(file);
 });
}

function resetProductForm(){
 document.getElementById('productForm').reset();
 document.getElementById('editId').value='';
 selectedProductImage='';
 document.getElementById('imagePreviewWrap').hidden=true;
 document.getElementById('imagePreview').src='';
}

function removeProductImage(){
 selectedProductImage='';
 document.getElementById('pImage').value='';
 document.getElementById('imagePreviewWrap').hidden=true;
 document.getElementById('imagePreview').src='';
}

function editProduct(id){
 const p=getProducts().find(x=>x.id===id);
 if(!p)return;

 document.getElementById('editId').value=id;
 document.getElementById('pName').value=p.name;
 document.getElementById('pCategory').value=p.category;
 document.getElementById('pPrice').value=p.price;
 document.getElementById('pEmoji').value=p.emoji||'🛍️';
 document.getElementById('pDesc').value=p.description||'';

 selectedProductImage=p.image||'';
 if(selectedProductImage){
  document.getElementById('imagePreview').src=selectedProductImage;
  document.getElementById('imagePreviewWrap').hidden=false;
 }
 showAdminTab('products',document.querySelectorAll('.admin-tabs button')[1]);
}

function deleteProduct(id){
 if(!confirm('Delete this product?'))return;
 putProducts(getProducts().filter(p=>p.id!==id));
 renderAdmin();
}

document.addEventListener('DOMContentLoaded',()=>{
 const fileInput=document.getElementById('pImage');

 fileInput.addEventListener('change',async()=>{
  const file=fileInput.files[0];
  if(!file)return;
  try{
   selectedProductImage=await compressImage(file);
   document.getElementById('imagePreview').src=selectedProductImage;
   document.getElementById('imagePreviewWrap').hidden=false;
  }catch(e){
   alert(e.message);
   fileInput.value='';
  }
 });

 document.getElementById('productForm').addEventListener('submit',e=>{
  e.preventDefault();

  const products=getProducts();
  const id=Number(document.getElementById('editId').value)||Date.now();

  const item={
   id,
   name:document.getElementById('pName').value.trim(),
   category:document.getElementById('pCategory').value.trim(),
   price:Number(document.getElementById('pPrice').value),
   emoji:document.getElementById('pEmoji').value||'🛍️',
   description:document.getElementById('pDesc').value.trim(),
   image:selectedProductImage
  };

  const index=products.findIndex(p=>p.id===id);
  if(index>=0)products[index]=item;
  else products.unshift(item);

  try{
   putProducts(products);
  }catch(err){
   alert('Storage full. Please choose a smaller photo.');
   return;
  }

  resetProductForm();
  renderAdmin();
  alert('Product saved successfully!');
 });
});

function changeOrderStatus(id,status){
 const orders=JSON.parse(localStorage.getItem('saanvi_order_enquiries')||'[]');
 const order=orders.find(x=>x.id===id);
 if(order)order.status=status;
 localStorage.setItem('saanvi_order_enquiries',JSON.stringify(orders));
 renderAdmin();
}

if(sessionStorage.getItem('saanvi_admin_preview')==='1'){
 window.addEventListener('DOMContentLoaded',loadAdmin);
}
