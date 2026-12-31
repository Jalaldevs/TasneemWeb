from pathlib import Path
import math, re, json
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from xml.sax.saxutils import escape

out=Path('output/pdf')
out.mkdir(exist_ok=True,parents=True)
W,H=A4
M=43
B=W-M*2
for face,file in [('Regular','segoeui'),('Bold','segoeuib'),('Semi','seguisb'),('Display','georgia'),('Mono','consola'),('MonoB','consolab')]:
    pdfmetrics.registerFont(TTFont(face, 'C:/Windows/Fonts/'+file+'.ttf'))
pdfmetrics.registerFontFamily('Regular',normal='Regular',bold='Bold',italic='Regular',boldItalic='Bold')
hexcol=colors.HexColor
ink='#102A42'; body='#254159';muted='#4D6578'; white='#FFFFFF'; line='#CCD9E2';faint='#F2F6F9';blue='#165AA0'
links={
'ncBuy':'https://www.namecheap.com/support/knowledgebase/article.aspx/10072/35/how-to-register-a-domain-name/',
'ncSearch':'https://www.namecheap.com/domains/domain-name-search/',
'gdSearch':'https://www.godaddy.com/domains',
'gdBuy':'https://www.godaddy.com/help/how-do-i-register-a-domain-with-godaddy-341',
'ncNS':'https://www.namecheap.com/support/knowledgebase/article.aspx/767/10/how-to-change-dns-for-a-domain/',
'gdNS':'https://www.godaddy.com/help/article/change-my-domain-nameservers-664',
'gdAccount':'https://dcc.godaddy.com/',
'ncAccount':'https://ap.www.namecheap.com/',
'github':'https://github.com/new',
'gitdocs':'https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github',
'cf':'https://dash.cloudflare.com/',
'assets':'https://developers.cloudflare.com/workers/static-assets/',
'spa':'https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/',
'build':'https://developers.cloudflare.com/workers/ci-cd/builds/',
'buildconfig':'https://developers.cloudflare.com/workers/ci-cd/builds/configuration/',
'ghaccess':'https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/',
'rates':'https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/',
'dns':'https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/',
'ns':'https://developers.cloudflare.com/dns/zone-setups/reference/domain-status/',
'dnssec':'https://developers.cloudflare.com/dns/dnssec/',
'ttl':'https://www.namecheap.com/support/knowledgebase/article.aspx/10593/10/what-is-ttl-timetolive-and-how-does-it-work/',
'custom':'https://developers.cloudflare.com/workers/configuration/routing/custom-domains/',
'tls':'https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/',
'www':'https://developers.cloudflare.com/rules/url-forwarding/examples/redirect-www-to-root/',
'rollback':'https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/',
'google':'https://support.google.com/webmasters/answer/9008080?hl=en',
'console':'https://search.google.com/search-console/',
}
links.update({
'r':'https://dashboard.render.com/',
'static':'https://render.com/docs/static-sites',
'web':'https://render.com/docs/web-services',
'free':'https://render.com/docs/free',
'pricing':'https://render.com/pricing',
'spaR':'https://render.com/docs/redirects-rewrites',
'rBuild':'https://render.com/docs/deploys',
'rDomain':'https://render.com/docs/custom-domains',
'rNC':'https://render.com/docs/configure-namecheap-dns',
'rCF':'https://render.com/docs/configure-cloudflare-dns',
'rBack':'https://render.com/docs/rollbacks',
'records':'https://www.namecheap.com/support/knowledgebase/article.aspx/434/2237/how-do-i-set-up-host-records-for-a-domain/',
'nctxt':'https://www.namecheap.com/support/knowledgebase/article.aspx/317/2237/how-do-i-add-txtspfdkimdmarc-records-for-my-domain/',
'prop':'https://support.google.com/webmasters/answer/34592?hl=en',
})
def color(x):return hexcol(x)
def width(s,f,z):return pdfmetrics.stringWidth(s,f,z)
def rect(x,y,w,h,fill,r=0,stroke=None):
    c.setFillColor(color(fill))
    if stroke: c.setStrokeColor(color(stroke));c.setLineWidth(.6)
    c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=int(bool(stroke)))
def rule(x,y,x2,y2,stroke=line,weight=.65):
    c.setStrokeColor(color(stroke));c.setLineWidth(weight);c.line(x,H-y,x2,H-y2)
def label(x,y,s,f='Regular',z=11,k=ink,align='left',maxw=None):
    w=width(s,f,z)
    if maxw and w>maxw+.2:print('WIDE',reg,page,round(w-maxw,1),s)
    c.setFont(f,z);c.setFillColor(color(k))
    p=x if align=='left' else (x-w/2 if align=='center' else x-w)
    c.drawString(p,H-y-z*.83,s)
    return w
def para(y,s,x=M,w=B,z=11.15,lead=16,fg=body):
    markup=escape(s)
    markup=re.sub(r'\*\*(.*?)\*\*',r'<b>\1</b>',markup)
    markup=re.sub(r'~(.*?)~',lambda m:'<font name="Mono" size="'+str(z*.96)+'" color="'+ink+'">'+m[1]+'</font>',markup)
    style=ParagraphStyle('copy',fontName='Regular',fontSize=z,leading=lead,textColor=color(fg),splitLongWords=0,spaceBefore=0,spaceAfter=0)
    p=Paragraph(markup,style)
    _,h=p.wrap(w,800)
    if p.getActualLineWidths0() and max(p.getActualLineWidths0())>w+1: print('PARA WIDE',page,round(max(p.getActualLineWidths0())-w,1),s[:65])
    p.drawOn(c,x,H-y-h+1)
    return y+h
def click(x,y,s,key,z=9.6):
    w=label(x,y,s,'Semi',z,blue)
    rule(x,y+z+1,x+w,y+z+1,'#93B6D6',.55)
    c.linkURL(links[key],(x,H-y-z-4,x+w,H-y+2),relative=0,thickness=0)
    return x+w
def field(x,y,w,name,title):
    label(x,y,title,'Semi',9.4,muted)
    rect(x,y+15,w,26,'#F3F7FA',3,line)
    c.acroForm.textfield(name=name,tooltip=title,borderWidth=0,x=x+1,y=H-y-40,width=w-2,height=24,
        fillColor=color('#F3F7FA'),textColor=color(ink),fontName='Helvetica',fontSize=10,maxlen=120)
def tick(y,key,txt):
    c.acroForm.checkbox(name=key,tooltip=txt,x=M,y=H-y-14,size=13.4,buttonStyle='check',
        checked=False,fieldFlags='',borderWidth=.85,borderColor=color(muted),fillColor=color(white),textColor=color(accent))
    label(M+24,y+1,txt,'Regular',10.7,body,maxw=B-26)
    return y+24
def item(y,n,title,s,gap=15,z=11.1):
    rect(M,y+1,22,22,tint,6)
    label(M+11,y+6.6,str(n),'Bold',10.6,accent,'center')
    label(M+33,y,title,'Bold',13.5,ink,maxw=B-33)
    return para(y+21,s,x=M+33,w=B-34,z=z,lead=15.8)+gap
def h2(y,s):
    label(M,y,s,'Bold',14.2,ink,maxw=B)
    return y+24
def note(y,ttl,s,warning=False):
    bg,edge=('#FFF5E3','#8D4900') if warning else (tint,accent)
    pos=c.getPageNumber()
    a=ParagraphStyle(name='q',fontName='Regular',fontSize=10.6,leading=15)
    p=Paragraph(re.sub(r'\*\*(.*?)\*\*',r'<b>\1</b>',escape(s)),a)
    _,h=p.wrap(B-34,500)
    rect(M,y,B,h+45,bg,6);rect(M,y,3,h+45,edge,1)
    label(M+15,y+10,ttl,'Bold',11.7,edge,maxw=B-32)
    return para(y+31,s,x=M+15,w=B-34,z=10.6,lead=15,fg=ink)+14
def snippet(y,lines):
    top=y
    h=len(lines)*14+20
    rect(M,top,B,h,ink,6)
    for i,ln in enumerate(lines):
        label(M+15,y+10+i*14,ln,'Mono',10.7,'#F5F9FF',maxw=B-28)
    return top+h
def table(y,heads,rows,cols,h=32,mono=(),z=10.35):
    assert abs(sum(cols)-B)<.1
    rect(M,y,B,24,ink,3)
    for i,row in enumerate([heads]+rows):
        x=M
        if i and i%2: rect(M,y,B,h,faint)
        for j,t in enumerate(row):
            f='Semi' if i==0 else ('Mono' if j in mono else ('Semi' if j==0 else 'Regular'))
            label(x+9,y+(6 if not i else (h-z)/2-.5),t,f,9.3 if i==0 else z,white if not i else body,maxw=cols[j]-16)
            x+=cols[j]
        y+=h if i else 24
        if i:rule(M,y,W-M,y)
    return y
def globe(x,y):
    c.saveState();c.translate(x,H-y);c.rotate(-19)
    c.setStrokeColor(color(bright));c.setLineWidth(1.25)
    c.circle(0,0,44,stroke=1,fill=0)
    c.ellipse(-23,-44,23,44,fill=0,stroke=1)
    c.line(0,-44,0,44);c.line(-44,0,44,0)
    for d in [21,-21]:
        w=math.sqrt(44**2-d**2);c.line(-w,d,w,d)
    c.setStrokeColor(color('#8AA5BD'));c.setLineWidth(.7)
    c.rotate(45);c.ellipse(-66,-12,66,12,stroke=1,fill=0)
    c.setFillColor(color(white));c.circle(56,6.35,3.8,stroke=0,fill=1);c.restoreState()
pages=['Choose the services','Prepare the repository','Deploy on Render','Connect Namecheap DNS','Check HTTPS and TTL','Verify with Google','Launch and hand over']
def head(n,title,deck):
    global page
    page=n
    c.bookmarkPage('p'+str(n));c.addOutlineEntry(pages[n-1],'p'+str(n),0,False)
    top=n==1
    if top: rect(0,0,W,185,ink)
    tone=bright if top else accent
    second='#DCE7F1' if top else muted
    for i in range(3):rect(M+i*5,31-i*3,3,6+3*i,tone,1)
    label(M+23,26,'WEBSITE LAUNCH GUIDE','Bold',9.6,white if top else ink)
    label(W-M,26,reg.upper()+'    /    GITHUB    /    RENDER','Semi',9.4,second,'right')
    if top:
        label(M,60,'Launch a site on Render','Display',28.5,white,maxw=B-112)
        label(M,105,reg+' + GitHub + Render','Semi',13.1,bright,maxw=B-110)
        label(M,135,'A client guide to domains, deployments and Google verification.','Regular',11.1,second)
        globe(W-M-51,112)
        return 206
    rule(M,49,W-M,49)
    label(M,67,str(n).zfill(2)+'    /    '+['','', 'GITHUB','RENDER DASHBOARD','NAMECHEAP DNS','VERIFICATION','GOOGLE SEARCH CONSOLE','CLIENT COPY'][n],'Bold',9.6,accent)
    label(M,88,title,'Display',25,ink,maxw=B)
    return para(129,deck,z=11.65,lead=16.5,fg=muted)+21
def end(y,ref):
    print(reg,page,'body ends',round(y),'free',round(753-y))
    if y>754:print('OVERFLOW',page)
    rule(M,764,W-M,764)
    x=M+label(M,777,'GUIDES','Bold',8.55,muted)+13
    for s,k in ref:x=click(x,775,s,k,9.2)+16
    if x>W-M+16:print('LINKS WIDE')
    label(M,802,'Website launch    /    '+reg+' + Render','Semi',9.2,muted)
    for i in range(1,8):
        x=W-M-7*23+(i-1)*23
        if i==page:rect(x,797,19,19,accent,4)
        label(x+9.5,801,str(i),'Bold' if i==page else 'Semi',9.9,white if i==page else muted,'center')
        c.linkRect('', 'p'+str(i), (x,H-817,x+20,H-796),relative=0,thickness=0)
    c.showPage()
def generate(provider):
    global reg,accent,tint,bright,c,page
    reg=provider
    accent,tint,bright=('#4146AA','#EFEEFF','#B7BAFF')
    c=Canvas(str(out/(reg+'-GitHub-Render.pdf')),pagesize=A4,pageCompression=1)
    c.setTitle('Website launch guide | '+reg+', GitHub and Render')
    c.setAuthor('Website launch guide');c.setSubject('Deployment, DNS, HTTPS, Search Console and client handover')
    c.setViewerPreference('DisplayDocTitle','true')
    y=head(1,'','')
    y=h2(y,'01    Know where each part lives')
    y=table(y,['Service','What you manage there'],[
        ['Namecheap','Buy and renew the domain. Edit DNS here if Namecheap hosts it.'],
        ['GitHub','Store the source code and approve changes to the site.'],
        ['Render','Build and serve the website, connect the domain and enable HTTPS.'],
        ['Google Search Console','Verify ownership and monitor how the site appears in Google Search.']
    ],[144,B-144],31,(),10.5)+20
    y=item(y,1,'Register the domain in the client’s account','Confirm the spelling, extension and renewal price. In Namecheap, open **Domains > Domain Name Search**. Choose the exact match, select **Add to Cart** and review the term, total and auto-renewal setting. Skip this step if the client owns the domain.')
    y=item(y,2,'Confirm ownership and payment','Use the client’s registrant details and a recovery email they can access independently. Have them approve the purchase and complete email verification. Save the receipt and renewal date. Render provides hosting and HTTPS. Email is a separate service.')
    y=item(y,3,'Agree on who can launch changes','Keep billing and domain ownership with the client. Enable two-factor authentication. Use invited access where available. Agree on a launch time and who approves the switch. Keep the existing website and mail running during setup.')
    y=note(y,'How to use the examples','Replace client.com with the client’s registered domain and client-project.onrender.com with the hostname Render assigns. Tasneem’s records on page 4 illustrate a real deployment. Use the page numbers below to jump between steps.')
    end(y,[('Domain search','ncSearch'),('Registration','ncBuy'),('Render dashboard','r'),('Service pricing','pricing')])

    y=head(2,'Prepare the GitHub repository','Choose the service by what the site needs after the build. A React site can use static hosting if the browser can run the finished files without a server process.')
    y=table(y,['Website','Render service','What must be ready'],[
        ['HTML, CSS and JS','Static Site','public/index.html and its public assets'],
        ['React + Vite','Static Site','A build that produces dist/index.html'],
        ['Node.js server','Web Service','A working production start command']
    ],[132,114,B-246],30,(),10.6)+16
    y=item(y,1,'Check the site locally','For plain HTML, put only public files in ~public/~. For Vite, install Node.js and npm. Run ~npm ci~ with a committed package-lock.json, or ~npm install~ to create one. Run ~npm run build~ and confirm the output folder. Test any separate API or form service.')
    y=item(y,2,'Choose or create a repository','For a site already on GitHub, push the reviewed changes to the intended branch and skip to step 3. For a new project, install Git and create an empty private GitHub repository. Leave README, license and .gitignore unchecked when creating the remote.',gap=8)
    y=para(y,'In your project folder, add ~.env*~, ~node_modules/~ and ~dist/~ to ~.gitignore~. Replace OWNER/REPO below with the actual GitHub path. Run one line at a time and check the staged files for secrets before committing.',z=10.6,lead=15)+8
    y=snippet(y,['git init -b main','git add .','git status','git commit -m "Prepare website for Render"','git remote add origin https://github.com/OWNER/REPO.git','git push -u origin main'])+15
    y=item(y,3,'Confirm the branch on GitHub','Sign in if prompted. Open the repository on GitHub and check the latest commit on ~main~ or your chosen branch. A Vite project needs its source, package.json and lockfile. Render will build the output folder.',gap=0)
    end(y,[('New repository','github'),('GitHub instructions','gitdocs'),('Static Sites','static'),('Web Services','web')])

    y=head(3,'Deploy the site on Render','Publish to the temporary Render address first. Keep the client’s domain pointed at the existing site until the new version is ready and approved.')
    y=item(y,1,'Connect GitHub','In the client’s Render workspace, choose **New > Static Site** or **New > Web Service**. Select GitHub as the Git provider, authorize the intended repository and choose **Connect**. Pick a service name, branch and project root. For a site at the repository root, leave Root Directory blank.')
    y=h2(y,'Enter the settings for your project')
    y=table(y,['Example project','Build command','Publish folder or start command'],[
        ['Plain HTML','echo ready','Publish Directory = public'],
        ['React + Vite','npm ci && npm run build','Publish Directory = dist'],
        ['Node.js, no build','npm ci','Start Command = npm start']
    ],[117,172,B-289],29,(),10.3)+10
    y=para(y,'~echo ready~ is a harmless placeholder for files that are already built. The npm examples assume a lockfile. Match the actual scripts and output folder. For Node, set secrets in Render, listen on ~0.0.0.0~ and use ~process.env.PORT~. Keep secrets out of browser code.',z=10.4,lead=14.8)+15
    y=item(y,2,'Deploy and inspect the result','Review the plan and price. Select **Create Static Site** or **Create Web Service**. Watch the build until it is live. Open its ~.onrender.com~ address. Test images, forms and links on desktop and mobile. Free Web Services sleep after 15 idle minutes. Allow for this delay when choosing a client plan.')
    y=item(y,3,'Add the public address in Render','Open the service’s **Settings > Custom Domains > Add Custom Domain**. Enter ~www.client.com~ first and save. Render adds ~client.com~ and redirects it to www. Entering the root first reverses the redirect. Copy the exact Render hostname for page 4.')
    y=note(y,'If refreshing a React page returns 404','For a Static Site with browser-side routing, open Redirects/Rewrites. Add a Rewrite from /* to /index.html and save. Use this only when one HTML file handles the app’s routes.')
    end(y,[('Render dashboard','r'),('Build options','rBuild'),('Routing','spaR'),('Free plan limits','free'),('Domains','rDomain')])

    y=head(4,'Connect the domain in Namecheap','Use these records when Namecheap manages DNS. Check the nameservers under Domain List > Manage. Keep them unchanged for this setup.')
    y=item(y,1,'Capture the existing records','Go to **Domain List > Manage > Advanced DNS > Host Records**. Save screenshots or an export, including redirects and email settings. If the nameservers point elsewhere, edit DNS with that provider. If they point to Cloudflare, use the alternative below.')
    y=item(y,2,'Replace only the web records being moved','At the approved launch time, edit or remove conflicting parking, URL redirect, A or CNAME entries for ~@~ and ~www~. Remove obsolete AAAA entries for those web addresses because Render uses IPv4. Keep email, verification and unrelated subdomain records.')
    y=h2(y,'Client template')
    y=table(y,['Type','Host','Value','TTL'],[
        ['A Record','@','216.24.57.1','Automatic'],
        ['CNAME Record','www','client-project.onrender.com','Automatic']
    ],[115,65,215,B-395],29,(1,2),10.7)+10
    y=para(y,'Use **Add New Record** for missing entries. ~@~ means the root domain. For ~www~, paste only the Render hostname, without https:// or a path. Save each row with the green checkmark. The TTL options are explained on page 5.',z=10.7,lead=15)+15
    y=h2(y,'Worked example for tasneem.store')
    y=table(y,['Type','Host','Value'],[
        ['A Record','@','216.24.57.1'],
        ['CNAME Record','www','tasneemweb.onrender.com']
    ],[115,65,B-180],27,(1,2),10.7)+15
    y=note(y,'If Cloudflare manages the client’s DNS','Skip the Namecheap table. In Cloudflare, open DNS > Records. For Render hosting, use CNAME records for both @ and www pointing to the client’s Render hostname. Set both to DNS only during verification. Follow Render’s Cloudflare guide below before enabling a proxy.',True)
    end(y,[('Namecheap login','ncAccount'),('Host records','records'),('Render + Namecheap','rNC'),('Render + Cloudflare','rCF')])

    y=head(5,'Verify both addresses and HTTPS','The DNS changes direct visitors to Render. Now confirm that Render recognizes both names and can serve the site securely.')
    y=item(y,1,'Verify the custom domains','Return to **Render > your service > Settings > Custom Domains**. Click **Verify** beside each pending address. Check that the root and www are verified. Render issues and renews the HTTPS certificates automatically.')
    y=item(y,2,'Test in a private browser window','Open both links below using the client’s domain. The final address should use www if you added www first. Check that a real inner page still works after a refresh. Stop if the browser reports a certificate problem.',gap=10)
    y=table(y,['Open this address','Expected result with www as the primary address'],[
        ['https://client.com','Redirects to https://www.client.com'],
        ['https://www.client.com','Loads the correct site without a certificate warning']
    ],[183,B-183],27,(0,),10.6)+19
    y=h2(y,'What does 30 minutes mean?')
    y=para(y,'TTL stands for **Time To Live**. It tells a DNS resolver how long it may reuse an answer. The website stays online and the record stays in place until someone changes it.',z=10.9,lead=15.4)+9
    y=table(y,['TTL setting','How long an answer can be reused'],[
        ['1 minute','60 seconds'],
        ['5 minutes','300 seconds'],
        ['30 minutes','1,800 seconds'],
        ['60 minutes','3,600 seconds'],
        ['Automatic','Normally 30 minutes for Namecheap A, CNAME and TXT records']
    ],[135,B-135],23,(),10.2)+12
    y=para(y,'If a resolver saved the old address at 10:00 with a 30-minute TTL, it may send visitors there until 10:30. Changing the TTL at 10:05 cannot shorten that saved answer.',z=10.55,lead=15)+12
    y=note(y,'For a planned move','If available, set a 1-minute TTL before the switch and let the previous TTL run out. Once both addresses work, change the TTL back to Automatic. If verification fails, check the DNS values and retry after cached answers expire.')
    end(y,[('Domain verification','rDomain'),('TTL explained','ttl'),('Namecheap DNS','rNC')])

    y=head(6,'Verify ownership with Google','Search Console is optional for hosting. Use it to confirm ownership and monitor Google Search performance. The website can already be live before this step.')
    y=item(y,1,'Create a Domain property','Sign in to **Google Search Console** with the client’s Google account. Select **Add property** or **Add website**, then **Domain**. Enter ~client.com~ without www, https:// or a path. Click **Continue**. This property includes the root and its subdomains.')
    y=item(y,2,'Copy the complete TXT value','Choose **TXT** and click **Copy**. Keep the verification window open. The record is specific to this property and account. Use the complete value from Google, including the ~google-site-verification=~ prefix.')
    y=item(y,3,'Add a separate TXT record at the active DNS provider','For Namecheap, open **Domain List > Manage > Advanced DNS > Host Records > Add New Record**. Enter the values below and save. If Cloudflare manages DNS, use **DNS > Records > Add record** there instead.',gap=9)
    y=table(y,['Type','Host','Value shown as an example','TTL'],[
        ['TXT Record','@','google-site-verification=...','Automatic']
    ],[109,63,224,B-396],31,(1,2),10.65)+10
    y=para(y,'**Replace the example with the entire copied value.** The three dots show where Google’s unique code goes. Other TXT records can remain at the same host.',z=10.6,lead=15)+15
    y=item(y,4,'Verify and keep the record','Return to Search Console and select **Verify**. After Google confirms ownership, open the property. Leave the verification TXT record in DNS. Have the client grant individual access to people who need the reports.')
    y=note(y,'If Google cannot find the record','Check the active DNS provider, host and full value. Confirm that the token belongs to this domain and account. A new TXT record can take time to appear. Retry later without changing the A or CNAME records that keep the site online.',True)
    end(y,[('Search Console','console'),('Add a property','prop'),('Google verification','google'),('Namecheap TXT records','nctxt')])

    y=head(7,'Launch and hand over the site','Fill in a separate copy for each client. Keep passwords, tokens and recovery codes in a secure password manager. The final checks below apply to the live website.')
    field(M,y,287,'client','Client / account owner')
    field(M+300,y,B-300,'renewal','Domain renewal date')
    y+=51
    field(M,y,287,'domain','Main website address')
    field(M+300,y,B-300,'launch_date','Launch date and approver')
    y+=51
    field(M,y,B,'repository','GitHub repository and production branch')
    y+=51
    field(M,y,B,'render','Render service and assigned onrender.com address')
    y+=51
    field(M,y,B,'backup','DNS provider and location of the previous DNS records')
    y+=59
    y=h2(y,'Before you deliver')
    for key,txt in [
        ('owner','The client owns the domain and has the account access and renewal details.'),
        ('dns','The active DNS provider was confirmed and the original settings are saved.'),
        ('email','MX, SPF, DKIM and DMARC are intact. Incoming and outgoing mail work where used.'),
        ('https','Both addresses open securely and redirect to the chosen main address.'),
        ('mobile','Phone and desktop layouts, links, forms and direct page loads work.'),
        ('search','Search Console is verified if requested. The client approved the live site.')
    ]: y=tick(y,key,txt)
    y+=10
    y=note(y,'Code  >  GitHub  >  Render deployment  >  Updated website','Push to the linked branch. With Auto-Deploy set to On Commit, Render publishes automatically. If it is off, use Manual Deploy > Deploy latest commit. Check the live page after deployment. Normal code updates need no DNS changes.')+10
    y=para(y,'**Recovery.** For a bad release, open **Deploys > Rollback** beside a working version and confirm. Render disables automatic deploys on rollback. Fix the code before turning them on again. For a DNS issue, restore the affected records from the backup.',z=10.5,lead=14.9)
    end(y,[('Render dashboard','r'),('Deploy options','rBuild'),('Rollbacks','rBack'),('Namecheap login','ncAccount')])
    c.save()

generate('Namecheap')

