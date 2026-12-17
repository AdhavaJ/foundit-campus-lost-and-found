import { Link, NavLink } from 'react-router-dom';
import { Search, Plus, Menu, X, LogOut, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
export default function Navbar() {
 const { user, logout } = useAuth(); const [open, setOpen] = useState(false);
 return <header className="site-header"><div className="container nav-wrap"><Link to="/" className="brand"><span className="brand-mark">f</span><span>found<span className="brand-dot">.</span>it</span></Link><button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X/> : <Menu/>}</button><nav className={open ? 'nav-links open' : 'nav-links'}><NavLink to="/browse" onClick={() => setOpen(false)}><Search size={16}/> Explore</NavLink>{user ? <><NavLink to="/mine" onClick={() => setOpen(false)}><UserRound size={16}/> My posts</NavLink><Link to="/post" className="nav-post" onClick={() => setOpen(false)}><Plus size={16}/> Post an item</Link><button className="nav-logout" onClick={logout}><LogOut size={16}/> Sign out</button></> : <><NavLink to="/login" onClick={() => setOpen(false)}>Sign in</NavLink><Link to="/register" className="nav-post" onClick={() => setOpen(false)}>Join the community <span>↗</span></Link></>}</nav></div></header>
}
