const labels = { Doctor: 'Doctors', Hospital: 'Hospitals', Blog: 'Blogs', BloodDonor: 'Blood donors', Ambulance: 'Ambulances', AmbulancePageSettings: 'Ambulance page' };
const words = value => value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
function locations(entry) {
  return [...new Set((entry.contexts || []).map(context => {
    context = context.replace(/\\/g, '/');
    const [model, id, field] = context.split(':');
    if (labels[model]) return `${labels[model]} / ${words((field || 'Details').split('.').pop())}`;
    if (model === 'Editor') return id;
    const site = context.includes('admin-site') ? 'Admin' : 'Website';
    const route = context.split('/app/')[1];
    if (route) return `${site} / ${words(route.replace(/^admin\//, '').replace(/\[.*?\]\//g, '').replace(/\/(page|layout)\.[^.]+$/, '').replace(/^(page|layout)\.[^.]+$/, 'Home').replace(/(Tab)?\.[^.]+$/, '').replace(/\//g, ' / '))}`;
    const component = context.split('/').pop()?.replace(/\.[^.]+$/, '');
    return `${site} / ${words(component || 'Shared text')}`;
  }))];
}
module.exports = { locations };
