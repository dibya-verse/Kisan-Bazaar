import { icons } from '../../utils/icons.js';
import { getImageSrc } from '../../api.js';

function toFixed2(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

export function getProductDialogTemplate(product) {
  const isCheckedTrue = !product || product.isActive !== false ? 'checked' : '';
  const isCheckedFalse = product && product.isActive === false ? 'checked' : '';
  const returnableChecked = !product || product.isReturnable !== false ? 'checked' : '';
  const nonReturnableChecked = product && product.isReturnable === false ? 'checked' : '';

  return `
    <div role="dialog" aria-modal="true" aria-labelledby="modal-title" class="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-2xl relative overflow-hidden flex flex-col slide-up border border-gray-100">
      <button aria-label="Close dialog" class="absolute top-6 right-6 z-20 p-2 text-gray-400 bg-gray-50 rounded-xl hover:bg-gray-100 hover:text-gray-900 transition-colors close-btn">${icons.x}</button>
      <div class="p-8 md:p-10 pb-12 overflow-y-auto">
        <div class="flex justify-between items-center mb-8 pb-6 border-b border-gray-100 pr-12">
          <div class="min-w-0">
            <h2 id="modal-title" class="text-2xl font-black text-gray-900 tracking-tight truncate">${product ? 'Edit Listing' : 'Create Listing'}</h2>
            <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Provide clear details for your produce</p>
          </div>
        </div>
        <form class="space-y-8" id="prod-form">
          <div class="space-y-4">
             <h3 class="text-xs font-black text-gray-900 uppercase tracking-widest border-b border-gray-50 pb-2">Basic Info</h3>
             <div class="grid grid-cols-2 gap-5">
               <div class="col-span-2 md:col-span-1">
                 <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1" for="prod-name">Product Name</label>
                 <input type="text" id="prod-name" name="name" class="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" value="${product?.name || ''}" aria-required="true" required placeholder="e.g. Fresh Red Tomatoes"/>
               </div>
               <div class="col-span-2 md:col-span-1">
                 <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1" for="cat-select">Category</label>
                 <select name="categoryId" id="cat-select" class="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" aria-required="true" required>
                    <option value="">Select Category...</option>
                 </select>
               </div>
             </div>
             
             <div class="col-span-2">
               <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1" for="prod-desc">Description</label>
               <textarea id="prod-desc" name="description" rows="3" class="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-sm font-medium text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm resize-none" placeholder="Describe quality, farm methods, etc...">${product?.description || ''}</textarea>
             </div>
          </div>

          <div class="space-y-4">
             <h3 class="text-xs font-black text-gray-900 uppercase tracking-widest border-b border-gray-50 pb-2">Pricing & Inventory</h3>
             <div class="grid grid-cols-2 md:grid-cols-4 gap-5">
               <div>
                 <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1" for="prod-price">Price (₹)</label>
                 <div class="relative">
                   <span class="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">₹</span>
                   <input type="number" id="prod-price" name="price" step="0.01" min="0" class="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-8 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" value="${toFixed2(product?.price ?? product?.variants?.[0]?.price ?? 0)}" aria-required="true" required/>
                 </div>
               </div>
               <div>
                 <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1" for="prod-mrp">MRP (₹)</label>
                 <div class="relative">
                   <span class="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">₹</span>
                   <input type="number" id="prod-mrp" name="mrp" step="0.01" min="0" class="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-8 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" value="${product?.mrp != null ? toFixed2(product.mrp) : (product?.price != null ? toFixed2(product.price) : '')}" placeholder="Optional"/>
                 </div>
               </div>
               <div>
                 <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1" for="prod-unit">Unit</label>
                 <input type="text" id="prod-unit" name="unit" class="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" value="${product?.unit ?? (product?.variants?.[0]?.unit) ?? 'kg'}" aria-required="true" required placeholder="kg, bunch, piece"/>
               </div>
               <div>
                 <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1" for="prod-stock">Stock</label>
                 <input type="number" id="prod-stock" name="stock" class="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" value="${product?.stock ?? (product?.variants?.[0]?.stock) ?? '0'}" aria-required="true" required/>
               </div>
             </div>
             <div id="variants-container" class="space-y-4 pt-2"></div>
             <div class="pt-3">
               <button type="button" id="add-variant-btn" class="py-2.5 px-4 bg-gray-100 text-gray-700 rounded-xl text-xs font-black hover:bg-gray-200 transition-all border border-gray-200">+ Add variant</button>
             </div>
          </div>
          
          <div class="space-y-4">
             <h3 class="text-xs font-black text-gray-900 uppercase tracking-widest border-b border-gray-50 pb-2">Logistics & Status</h3>
             <div class="grid grid-cols-2 gap-5">
               <div class="col-span-2 md:col-span-1">
                 <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1" for="prod-loc">Farm Location</label>
                 <input type="text" id="prod-loc" name="location" class="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" value="${product?.location || ''}" placeholder="e.g. Nashik, MH"/>
               </div>
               <div class="col-span-2 md:col-span-1 border border-gray-100 rounded-xl p-3 bg-gray-50 shadow-sm flex items-center">
                 <div class="w-full">
                   <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Visibility</label>
                   <div class="flex items-center gap-6">
                     <label class="flex items-center gap-2 cursor-pointer group">
                       <input type="radio" name="isActive" value="true" ${isCheckedTrue} class="w-4 h-4 text-green-600 focus:ring-green-500 border-gray-300">
                       <span class="text-xs font-bold text-gray-700 group-hover:text-green-700 transition-colors">Active</span>
                     </label>
                     <label class="flex items-center gap-2 cursor-pointer group">
                       <input type="radio" name="isActive" value="false" ${isCheckedFalse} class="w-4 h-4 text-gray-400 focus:ring-gray-500 border-gray-300">
                       <span class="text-xs font-bold text-gray-500 group-hover:text-gray-900 transition-colors">Hidden</span>
                     </label>
                   </div>
                 </div>
               </div>
               <div class="col-span-2 md:col-span-1 border border-gray-100 rounded-xl p-3 bg-gray-50 shadow-sm flex items-center">
                 <div class="w-full">
                   <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Returns</label>
                   <div class="flex items-center gap-6">
                     <label class="flex items-center gap-2 cursor-pointer group">
                       <input type="radio" name="isReturnable" value="true" ${returnableChecked} class="w-4 h-4 text-green-600 focus:ring-green-500 border-gray-300">
                       <span class="text-xs font-bold text-gray-700 group-hover:text-green-700 transition-colors">Returnable</span>
                     </label>
                     <label class="flex items-center gap-2 cursor-pointer group">
                       <input type="radio" name="isReturnable" value="false" ${nonReturnableChecked} class="w-4 h-4 text-gray-400 focus:ring-gray-500 border-gray-300">
                       <span class="text-xs font-bold text-gray-500 group-hover:text-gray-900 transition-colors">Non-returnable</span>
                     </label>
                   </div>
                 </div>
               </div>
             </div>
          </div>
          
          <div class="space-y-4">
            <h3 class="text-xs font-black text-gray-900 uppercase tracking-widest border-b border-gray-50 pb-2">Product images</h3>
            <p class="text-xs text-gray-500">Upload one or more images. The system will map them automatically. First image is the main display image.</p>
            <div id="product-images-container" class="space-y-3"></div>
            <div class="flex flex-wrap gap-2">
              <button type="button" id="add-product-image-btn" class="py-2.5 px-4 bg-gray-100 text-gray-700 rounded-xl text-xs font-black hover:bg-gray-200 transition-all">+ Add image</button>
              <input type="file" id="img-file-input" class="hidden" accept="image/*" aria-label="Upload image"/>
              <button type="button" id="img-upload-btn" class="py-2.5 px-4 bg-white border border-gray-200 shadow-sm rounded-xl text-xs font-black text-gray-700 hover:text-green-700 hover:border-green-200 transition-all">Upload & add</button>
            </div>
          </div>

          <div class="pt-4 flex gap-3">
             <button type="button" class="w-full bg-gray-100 text-gray-700 rounded-2xl py-4 font-black text-sm hover:bg-gray-200 transition-all close-btn" onclick="event.preventDefault()">Cancel</button>
             <button type="submit" class="w-full bg-green-600 text-white rounded-2xl py-4 font-black text-sm shadow-xl shadow-green-600/20 hover:bg-green-700 hover:-translate-y-0.5 transition-all" id="submit-prod-btn">
               ${product ? 'Save Changes' : 'Create Listing'}
             </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function getFarmerOrderDetailTemplate(order) {
  const customer = order.client || order.user || {};
  const itemsHtml = (order.items || []).map(i => `
    <div class="flex items-center gap-4 py-4 group">
      <div class="w-14 h-14 bg-gray-50 rounded-2xl overflow-hidden border border-gray-200 shadow-sm flex-shrink-0">
         <img src="${getImageSrc(i.product?.imageUrl)}" class="w-full h-full object-cover transition-transform group-hover:scale-110 duration-500"/>
      </div>
      <div class="flex-1 min-w-0">
        <p class="font-black text-gray-900 text-sm truncate">${i.product?.name || 'Item'}</p>
        <p class="text-[10px] font-black text-gray-500 uppercase tracking-widest mt-0.5">${i.quantity} Units @ ₹${Number(i.price).toFixed(2)}</p>
      </div>
      <p class="font-black text-gray-900 text-lg">₹${(i.price * i.quantity).toFixed(2)}</p>
    </div>
  `).join('');

  return `
    <div class="bg-gray-50/80 rounded-3xl p-6 border border-gray-200 shadow-sm relative overflow-hidden">
      <div class="absolute right-0 top-0 w-24 h-24 bg-green-500/5 rounded-bl-full"></div>
      <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 relative z-10">Customer Info</p>
      <p class="text-sm font-black text-gray-900 relative z-10">${customer.firstName || ''} ${customer.lastName || ''}</p>
      <p class="text-xs font-bold text-gray-600 mt-1 relative z-10 flex items-center gap-2"><span class="inline-flex [&_svg]:w-4 [&_svg]:h-4">${icons.phone}</span> ${customer.phone || 'No phone'}</p>
      <p class="text-xs font-bold text-gray-600 mt-1 relative z-10 flex items-center gap-2"><span class="inline-flex [&_svg]:w-4 [&_svg]:h-4">${icons.mapPin}</span> ${customer.location || 'No location'}</p>
    </div>

    <div class="space-y-2 mt-6">
      <h3 class="text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">Items Sold</h3>
      <div class="divide-y divide-gray-100">${itemsHtml}</div>
    </div>

    ${['dispatched', 'out_for_delivery'].includes(order.status) && order.otp ? `
    <div class="bg-green-50 rounded-2xl p-5 border border-green-100">
      <p class="text-[10px] font-black text-green-700 uppercase tracking-widest mb-2">Delivery verification OTP</p>
      <p class="text-2xl font-black text-green-800 tracking-widest">${order.otp}</p>
      <p class="text-xs text-green-600 mt-2">Share this code with the delivery partner to complete delivery.</p>
    </div>
    ` : ''}
    ${order.status === 'delivered' && order.proofOfDeliveryUrl ? `
    <div class="space-y-4 pt-6 mt-4 border-t border-gray-100">
      <h3 class="text-xs font-black text-gray-400 uppercase tracking-widest">Fulfillment Proof</h3>
      <div class="rounded-3xl overflow-hidden border border-gray-200 shadow-sm aspect-video bg-gray-50 relative group">
         <img src="${getImageSrc(order.proofOfDeliveryUrl)}" class="w-full h-full object-cover transition-transform group-hover:scale-105 duration-500"/>
      </div>
    </div>
    ` : ''}

    ${['accepted', 'dispatched', 'delivered'].includes(order.status) ? `
    <div class="pt-8">
      <button type="button" class="download-invoice-btn w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl hover:bg-black hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2" data-order-id="${order.id}">
         <span class="inline-flex [&_svg]:w-5 [&_svg]:h-5">${icons.document}</span> Download Invoice
      </button>
    </div>
    ` : ''}
  `;
}