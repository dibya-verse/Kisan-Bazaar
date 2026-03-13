// Contains templates that might be specific to admin dashboard parts (though currently most are in renderers.js)
// So we can stick static things here if needed.
export function getNoUnassignedQueueTemplate() {
    return '<tr><td class="py-4 px-3 text-xs text-gray-400 font-bold uppercase tracking-widest" colspan="3">No unassigned deliveries</td></tr>';
}

export function getNoReturnsQueueTemplate() {
    return '<tr><td class="py-4 px-3 text-xs text-gray-400 font-bold uppercase tracking-widest" colspan="4">No open return requests</td></tr>';
}
