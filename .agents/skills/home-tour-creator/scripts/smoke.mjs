// node scripts/smoke.mjs path/to/site [phone] (puppeteer-core and CHROME_PATH required)
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
const require = createRequire(resolve('tour-test.cjs'))
const puppeteer = require('puppeteer-core')
const phone = process.argv.includes('phone')
const args = ['--enable-webgl']
if (process.env.WEBGL_BACKEND) args.push('--use-angle='+process.env.WEBGL_BACKEND)
const browser = await puppeteer.launch({
  ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel:'chrome'}),
  args, defaultViewport: phone ? {width:390,height:844,isMobile:true,hasTouch:true} : {width:1280,height:800}
})
try {
  const page = await browser.newPage()
  const errors = [], requests = []
  page.on('pageerror', e=>{ errors.push(e.message); console.error(e.message) })
  page.on('requestfailed', r=>errors.push(r.url()))
  page.on('request', r=>requests.push(r.url()))
  page.on('console', msg=>{if (msg.type()==='error') { errors.push(msg.text()); console.error(msg.text()) }})
  const entry = process.argv[2] || 'site'
  const url = /^https?:/.test(entry) ? entry : pathToFileURL(resolve(entry,'index.html')).href
  await page.goto(url)
  const wait = async target => page.waitForFunction(t => typeof ready!=='undefined' && ready && mode===t,
    {timeout:20000},target)
  const click = async selector => {
    await page.waitForSelector(selector,{visible:true,timeout:4000})
    if (phone) await page.tap(selector)
    else await page.click(selector)
  }
  const show = async mode => {await click('[data-mode="'+mode+'"]');await wait(mode)}
  const tap = async (x,y) => phone ? page.touchscreen.tap(x,y) : page.mouse.click(x,y)
  const x = phone ? 195 : 640, y = phone ? 422 : 400
  const pose = () => page.evaluate(()=>[station.id,state.id,...eye.toArray(),yaw,pitch])
  await wait('pano')
  const diagonal = () => page.evaluate(() =>
    360/Math.PI * Math.atan(Math.tan(camera.fov*Math.PI/360) * Math.hypot(1, camera.aspect)))
  assert(Math.abs(await diagonal()-108)<0.01)
  const [first,other,firstState] = await page.evaluate(()=>[station.id, station.links?.[0],state])
  assert(!requests.some(u=>u.endsWith(firstState.mesh)))
  assert(!requests.some(u=>u.endsWith(firstState.shots[first].still.file)))
  assert.equal(await page.$$eval('#markers button', v=>v.length),0)
  await tap(x,y)
  const link=await page.$('#markers [data-station]:not([hidden])')
  if (link) {
    const id=await link.evaluate(b=>b.dataset.station)
    await click('[data-station="'+id+'"]')
    await wait('pano')
    assert.equal((await pose())[0], id)
    console.log('hotspot',id)
  } else if (other) console.log('First link outside viewport. Check after rotation.')
  const source = await pose()
  await page.mouse.move(x,y)
  await page.mouse.wheel({deltaY:-500})
  await page.waitForFunction(()=>scale>1.2)
  const zoomed = await diagonal()
  assert(zoomed<100)
  await show('live')
  assert(Math.abs(await diagonal()-zoomed)<0.01)
  await show('pano')
  assert(Math.abs(await diagonal()-108)<0.01)
  await show('live')
  assert.deepEqual(await pose(),source)
  await show('still')
  assert(await page.evaluate(()=>document.querySelector('#photo').naturalWidth>0))
  const last=await page.evaluate(()=>db.states.at(-1).id)
  await page.select('#state',last)
  await wait('still')
  assert.equal((await pose())[1], last)
  await show('bird')
  await show('plan')
  await click('#ruler')
  await tap(x-18,y+8)
  await tap(x+18,y+8)
  const reading=await page.$eval('#status', e=>e.textContent)
  assert.match(reading,/\d+ mm/, 'Choose a pair of floor points for this plan. Received '+reading)
  await click('#ruler')
  if (await page.evaluate(()=>db.services.length>0)) {
    await click('#mep')
    await wait('plan')
    await click('#markers [data-point]:not([hidden])')
    const point=await page.evaluate(()=>selected.station)
    await click('#visit')
    await wait('pano')
    assert.equal((await pose())[0],point)
  }
  assert.equal(page.url(), url)
  assert.deepEqual(errors,[])
  console.log(phone?'phone':'desktop','lazy assets, poses, modes, state, service links and ruler OK',reading)
} finally {await browser.close()}
