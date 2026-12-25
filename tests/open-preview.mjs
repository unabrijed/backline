import {fileURLToPath} from 'node:url'

// Fulfil browser requests from the preview directory. No listening socket or
// running preview server is needed, and tests never contact a remote origin.
export async function openPreview(page){
  const origin='http://127.0.0.1:4177'
  const root=new URL('../preview/',import.meta.url)
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    const path=url.pathname==='/'?'index.html':url.pathname.slice(1)
    if(url.origin!==origin||!/^([\w-]+\/)*[\w.-]+\.(m?js|css|html|svg|png|woff2)$/.test(path))return route.abort()
    return route.fulfill({path:fileURLToPath(new URL(path,root)),...(/\.m?js$/.test(path)?{contentType:'text/javascript'}:{})})
  })
  await page.goto(origin)
}
