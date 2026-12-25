export interface Branch {
  id: string
  name: string
  city: string
  state: string
  address: string
  phone: string
  hours: string
  position: { top: string; left: string }
}

export const branches: Branch[] = [
  {
    id: 'br-lucknow',
    name: 'Lucknow Gomti Nagar Branch',
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    address: '2nd Floor, Vibhuti Khand, Gomti Nagar, Lucknow – 226010',
    phone: '+91 522 400 1122',
    hours: 'Mon – Sat, 9:30 AM – 6:00 PM',
    position: { top: '34%', left: '52%' },
  },
  {
    id: 'br-varanasi',
    name: 'Varanasi Cantt Branch',
    city: 'Varanasi',
    state: 'Uttar Pradesh',
    address: 'Near Cantt Railway Station, Varanasi – 221002',
    phone: '+91 542 400 3344',
    hours: 'Mon – Sat, 9:30 AM – 6:00 PM',
    position: { top: '40%', left: '60%' },
  },
  {
    id: 'br-patna',
    name: 'Patna Boring Road Branch',
    city: 'Patna',
    state: 'Bihar',
    address: 'Boring Road Crossing, Patna – 800001',
    phone: '+91 612 400 5566',
    hours: 'Mon – Sat, 9:30 AM – 6:00 PM',
    position: { top: '38%', left: '68%' },
  },
  {
    id: 'br-jaipur',
    name: 'Jaipur Malviya Nagar Branch',
    city: 'Jaipur',
    state: 'Rajasthan',
    address: 'Malviya Nagar Main Road, Jaipur – 302017',
    phone: '+91 141 400 7788',
    hours: 'Mon – Sat, 9:30 AM – 6:00 PM',
    position: { top: '30%', left: '40%' },
  },
  {
    id: 'br-indore',
    name: 'Indore Vijay Nagar Branch',
    city: 'Indore',
    state: 'Madhya Pradesh',
    address: 'Vijay Nagar Square, Indore – 452010',
    phone: '+91 731 400 9900',
    hours: 'Mon – Sat, 9:30 AM – 6:00 PM',
    position: { top: '48%', left: '42%' },
  },
  {
    id: 'br-nagpur',
    name: 'Nagpur Sitabuldi Branch',
    city: 'Nagpur',
    state: 'Maharashtra',
    address: 'Sitabuldi Main Road, Nagpur – 440012',
    phone: '+91 712 400 1133',
    hours: 'Mon – Sat, 9:30 AM – 6:00 PM',
    position: { top: '58%', left: '46%' },
  },
]
