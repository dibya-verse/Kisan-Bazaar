import { getBrowseLayoutTemplate, getCategoryItemTemplate } from './browseTemplates.js';

export function renderLayout(container) {
  container.innerHTML = getBrowseLayoutTemplate();
}

export function renderCategoryNavElements(navContainer, categories, currentCategory) {
  const items = [{ slug: '', name: 'All', icon: '🏠' }, ...categories];
  navContainer.innerHTML = items.map(c => getCategoryItemTemplate(c, currentCategory === c.slug)).join('');
}

export function renderPaginationElements(container, meta, currentPage, onPageChange) {
  const div = container.querySelector('#pagination');
  if (!meta || meta.total <= 12) { 
    div.classList.add('hidden'); 
    return; 
  }
  
  div.classList.remove('hidden');
  div.innerHTML = '';
  
  const totalPages = Math.ceil(meta.total / 12);
  for (let i = 1; i <= Math.min(totalPages, 5); i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'w-10 h-10 rounded-xl border border-gray-200 font-black text-sm transition-colors ' + 
                   (i === currentPage ? 'bg-green-600 text-white border-green-600 shadow-md shadow-green-200' : 'bg-white text-gray-700 hover:bg-gray-50');
    btn.textContent = i;
    btn.onclick = () => onPageChange(i);
    div.appendChild(btn);
  }
}
