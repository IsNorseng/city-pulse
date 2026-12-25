import {render} from 'preact';
import Home from './app/page';
import './components/reader.css';

const root = document.getElementById('app')!;
root.replaceChildren();
render(<Home/>,root);
