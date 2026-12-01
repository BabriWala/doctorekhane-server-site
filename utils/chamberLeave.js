const dayInDhaka = (date = new Date()) => new Date(date).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
const validDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const validLeave = chamber => (!chamber.leaveFrom && !chamber.leaveTo) || (validDay(chamber.leaveFrom) && validDay(chamber.leaveTo) && chamber.leaveFrom <= chamber.leaveTo);
const isOnLeave = (chamber, date = new Date()) => Boolean(chamber.leaveFrom && chamber.leaveTo && chamber.leaveFrom <= dayInDhaka(date) && dayInDhaka(date) <= chamber.leaveTo);
module.exports = { dayInDhaka, validLeave, isOnLeave };
