import React from 'react'; import ReactDOM from 'react-dom/client'; import { CssBaseline,ThemeProvider,createTheme } from '@mui/material'; import App from './App';
const theme=createTheme({palette:{primary:{main:'#00695c'},secondary:{main:'#ff6f00'},background:{default:'#f5f7f8'}},shape:{borderRadius:12},typography:{fontFamily:'Inter,Roboto,Arial,sans-serif',h4:{fontWeight:700}}});
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><ThemeProvider theme={theme}><CssBaseline/><App/></ThemeProvider></React.StrictMode>);
