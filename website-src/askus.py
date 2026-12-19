"""Dec 19, Yaniv: "our integration page can have something like this too", beside a reference banner that reads
"Using something else? Ask us" with a column of partner logos slowly passing a dashed "+" tile. Arrow's version is
navy with the home hero's diamonds, and the logos are partners already listed on /integrations. The button opens a
short form that posts to /api/lead as an integration request."""
from html import escape as E

# (file under /img, width, height, alt): only partners that /integrations already lists
LOGOS = [("integrations/zocdoc.svg", 195.3, 75, "Zocdoc"), ("integrations/quest.png", 206, 67, "Quest Diagnostics"),
         ("integrations/labcorp.svg", 196, 52, "Labcorp"), ("integrations/surescripts.svg", 182, 48, "Surescripts"),
         ("integrations/stripe.svg", 468, 222.5, "Stripe"), ("partners/gusto.svg", 333.8, 127, "Gusto"),
         ("integrations/quickbooks.svg", 162, 31, "QuickBooks"), ("partners/ramp.svg", 113, 30, "Ramp"),
         ("integrations/xero.svg", 210, 60, "Xero"), ("integrations/adp.svg", 248.3, 112.8, "ADP"),
         ("partners/brex.svg", 114, 30, "Brex"), ("integrations/google.svg", 139.9, 44, "Google"),
         ("integrations/rippling.svg", 772.2, 110, "Rippling"), ("integrations/microsoft.svg", 604, 129, "Microsoft")]


def tile(src, w, h, a):
    tw = 72  # logos fit a 72 x 26 box
    ht = min(26, tw * h / w)
    return f'<li><img src="/img/{src}?v=20261209b" width="{round(ht * w / h)}" height="{round(ht)}" alt="" loading="lazy" decoding="async"></li>'


def dialog():
    """The Request an integration form. Any button with data-ib-open opens it (the banner here, the + tile in
    the /platform wheel)."""
    return f'''<dialog class="ib-dlg" id="ib-dlg" aria-labelledby="ib-dh"><form class="ib-form" id="ib-form" method="post" action="/api/lead" novalidate>
<button class="ib-x" type="button" data-ib-close aria-label="Close">&times;</button>
<h2 id="ib-dh">Request an integration</h2><p class="ib-lede">Tell us what you use, and we'll email you where it stands.</p>
<input type="hidden" name="type" value="integration">
<label>Which tool or system?<input name="tool" required maxlength="200" autocomplete="off" placeholder="For example, Labcorp or Gusto"></label>
<label>Work email<input name="email" type="email" required autocomplete="email" inputmode="email"></label>
<div class="ib-2"><label>Your name<input name="name" autocomplete="name"></label><label>Practice<input name="practice" autocomplete="organization"></label></div>
<label class="ib-hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
<p class="ib-err" role="alert" hidden></p>
<button class="ib-send" type="submit">Send request</button></form>
<div class="ib-ok" hidden tabindex="-1"><h2>Thanks, we got it.</h2><p>We'll email <b data-ib-who></b> about where that integration stands.</p><button class="ib-send" type="button" data-ib-close>Done</button></div>
</dialog>
<script>(function(){{var d=document.getElementById('ib-dlg');if(!d||!d.showModal)return;var f=document.getElementById('ib-form'),ok=d.querySelector('.ib-ok'),err=d.querySelector('.ib-err');
document.querySelectorAll('[data-ib-open]').forEach(function(b){{b.addEventListener('click',function(){{f.hidden=false;ok.hidden=true;err.hidden=true;d.showModal();f.querySelector('input[name=tool]').focus();if(window.arrowTrack)arrowTrack('integration_request_open')}})}});
d.querySelectorAll('[data-ib-close]').forEach(function(b){{b.addEventListener('click',function(){{d.close()}})}});
d.addEventListener('click',function(e){{if(e.target===d)d.close()}});
f.addEventListener('submit',async function(e){{e.preventDefault();var t=f.tool.value.trim(),m=f.email.value.trim();
if(!t){{err.textContent='Tell us which tool you use.';err.hidden=false;f.tool.focus();return}}
if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(m)){{err.textContent='Enter a valid work email.';err.hidden=false;f.email.focus();return}}
var data=Object.fromEntries(new FormData(f).entries());data.notes='Integration requested: '+t;data.page=location.href;if(window.ARIYA_ATTR)Object.assign(data,ARIYA_ATTR(),{{type:'integration',page:location.href}});
var s=f.querySelector('.ib-send');s.disabled=true;
try{{var r=await fetch('/api/lead',{{method:'POST',headers:{{'content-type':'application/json'}},body:JSON.stringify(data)}});if(!r.ok)throw 0}}
catch(x){{s.disabled=false;err.textContent='Something went wrong. Check your email and try again.';err.hidden=false;return}}
s.disabled=false;if(window.arrowLead)arrowLead('integration_request',data);f.reset();f.hidden=true;ok.querySelector('[data-ib-who]').textContent=m;ok.hidden=false;ok.focus()}})}})();</script>'''


def banner():
    tiles = "".join(tile(*l) for l in LOGOS)
    return f'''<section class="ib" aria-labelledby="ib-h"><div class="ib-card">
<div class="ib-tx"><h2 id="ib-h">Using something else? <em class="ib-em">Ask us</em></h2>
<p>We add new integrations all the time. Tell us which tool you use, and we'll let you know where it stands.</p>
<button class="ib-btn" type="button" data-ib-open aria-haspopup="dialog">Request an integration</button></div>
<div class="ib-strip" aria-hidden="true"><div class="ib-run"><ul>{tiles}</ul><ul>{tiles}</ul></div><div class="ib-plus"><span></span></div></div>
</div>
{dialog()}
</section>'''
