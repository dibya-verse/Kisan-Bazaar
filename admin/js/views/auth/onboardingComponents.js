function requiredLabel(label, required) {
  const requiredHtml = required ? ' <span class="text-red-500">*</span>' : '';
  return `<label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">${label}${requiredHtml}</label>`;
}

function textInput({ id, label, placeholder, type = 'text', required = false }) {
  return `
    <div>
      ${requiredLabel(label, required)}
      <input type="${type}" id="${id}" data-required="${required}" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all" placeholder="${placeholder}"/>
    </div>
  `;
}

function selectInput({ id, label, options = [], required = false }) {
  const optionHtml = options
    .map((option) => `<option value="${option.value}">${option.label}</option>`)
    .join('');

  return `
    <div>
      ${requiredLabel(label, required)}
      <select id="${id}" data-required="${required}" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all appearance-none">
        ${optionHtml}
      </select>
    </div>
  `;
}

export function renderRoleCards(roleKeys, roleConfig, iconSet) {
  return roleKeys
    .map((role) => {
      const config = roleConfig[role];
      const icon = iconSet[config.icon] || iconSet.user;
      return `
        <button type="button" class="role-card group p-6 rounded-[2rem] border-2 border-gray-50 bg-gray-50/50 flex items-center gap-6 cursor-pointer transition-all hover:bg-white hover:border-green-200 hover:scale-[1.02] active:scale-95" data-reg-role="${role}">
          <div class="w-16 h-16 bg-white rounded-3xl flex items-center justify-center text-gray-300 group-[.selected]:text-green-600 group-[.selected]:shadow-lg group-[.selected]:shadow-green-500/10 transition-all shadow-sm border border-gray-100">
            <span class="w-8 h-8">${icon}</span>
          </div>
          <div class="text-left">
            <h4 class="font-black text-gray-900 text-sm tracking-tight">${config.label}</h4>
            <p class="text-[9px] font-bold text-gray-400 uppercase mt-1 tracking-widest">${config.description}</p>
          </div>
        </button>
      `;
    })
    .join('');
}

export function renderStepIndicator(total, current) {
  return Array.from({ length: total }, (_, index) => {
    const active = index <= current;
    return `<div class="w-6 h-1 ${active ? 'bg-green-600' : 'bg-gray-200'} rounded-full"></div>`;
  }).join('');
}

export function renderStepPanels(stepDefs) {
  return stepDefs
    .map((step, index) => {
      const hiddenClass = index === 0 ? '' : 'hidden';
      if (step.id === 'profile') {
        return `
          <div class="reg-step-panel ${hiddenClass} space-y-4" data-step-index="${index}" data-step-id="profile">
            <div class="grid grid-cols-2 gap-4">
              ${textInput({ id: 'reg-fname', label: 'First Name', placeholder: 'e.g. Rahul', required: true })}
              ${textInput({ id: 'reg-lname', label: 'Last Name', placeholder: 'Sharma' })}
            </div>
            ${textInput({ id: 'reg-email', label: 'Email Identification', type: 'email', placeholder: 'name@domain.com', required: true })}
            ${textInput({ id: 'reg-phone', label: 'Contact Number', type: 'tel', placeholder: '+91', required: true })}
          </div>
        `;
      }

      if (step.id === 'farm') {
        return `
          <div class="reg-step-panel ${hiddenClass} space-y-4" data-step-index="${index}" data-step-id="farm">
            ${textInput({ id: 'reg-farm-name', label: 'Farm / Business Name', placeholder: 'e.g. Green Valley Farms', required: true })}
            ${textInput({ id: 'reg-crops', label: 'Primary Crops & Produce', placeholder: 'e.g. Wheat, Tomatoes', required: true })}
          </div>
        `;
      }

      if (step.id === 'delivery') {
        return `
          <div class="reg-step-panel ${hiddenClass} space-y-4" data-step-index="${index}" data-step-id="delivery">
            ${selectInput({
              id: 'reg-vehicle',
              label: 'Vehicle Category',
              required: true,
              options: [
                { value: 'bike', label: 'Two Wheeler (Bike/Scooter)' },
                { value: 'truck', label: 'Light Utility Vehicle (Pickup)' },
                { value: 'van', label: 'Delivery Van' },
              ],
            })}
            ${textInput({ id: 'reg-license', label: 'Driving License Number', placeholder: 'DL-00XXX0000', required: true })}
          </div>
        `;
      }

      return `
        <div class="reg-step-panel ${hiddenClass} space-y-4" data-step-index="${index}" data-step-id="credentials">
          ${textInput({ id: 'reg-password', label: 'Secret Password', type: 'password', placeholder: '••••••••', required: true })}
        </div>
      `;
    })
    .join('');
}
