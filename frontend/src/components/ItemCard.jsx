import { Link } from 'react-router-dom';
import { MapPin, CalendarDays } from 'lucide-react';
import { imageUrl } from '../services/api';
export default function ItemCard({ item }) {
 return <Link to={`/items/${item._id}`} className="item-card"><div className="item-image" style={item.imageUrl ? { backgroundImage: `url(${imageUrl(item.imageUrl)})` } : {}}><span className={`status-pill ${item.status}`}>{item.status === 'lost' ? 'Lost item' : item.status === 'found' ? 'Found item' : 'Resolved'}</span>{!item.imageUrl && <span className="image-placeholder">{item.category === 'Books' ? '📚' : item.category === 'Electronics' ? '🎧' : item.category === 'Clothing' ? '🧥' : item.category === 'ID/Cards' ? '🪪' : item.category === 'Accessories' ? '👜' : '🔎'}</span>}</div><div className="item-card-body"><div className="item-card-top"><span className="category-label">{item.category}</span><span className="item-date"><CalendarDays size={13}/>{new Date(item.date).toLocaleDateString(undefined, { month:'short', day:'numeric' })}</span></div><h3>{item.title}</h3><p>{item.description}</p><div className="item-location"><MapPin size={14}/>{item.location}</div></div></Link>
}
