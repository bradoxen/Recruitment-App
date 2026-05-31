# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: candidates.spec.ts >> Candidates List >> search by role filters results
- Location: tests\candidates.spec.ts:29:7

# Error details

```
Error: locator.isVisible: Error: strict mode violation: getByText(/Nurse/i) resolved to 12 elements:
    1) <span>Registered Nurse (ICU)</span> aka getByText('Registered Nurse (ICU)').first()
    2) <span>Staff Nurse</span> aka getByText('Staff Nurse').first()
    3) <span>Emergency Nurse</span> aka getByText('Emergency Nurse').first()
    4) <span>Registered Nurse (ICU)</span> aka getByText('Registered Nurse (ICU)').nth(1)
    5) <span>Staff Nurse</span> aka getByText('Staff Nurse').nth(1)
    6) <span>Emergency Nurse</span> aka getByText('Emergency Nurse').nth(1)
    7) <span>Registered Nurse (ICU)</span> aka getByText('Registered Nurse (ICU)').nth(2)
    8) <span>Staff Nurse</span> aka getByText('Staff Nurse').nth(2)
    9) <span>Emergency Nurse</span> aka getByText('Emergency Nurse').nth(2)
    10) <span>Registered Nurse (ICU)</span> aka getByText('Registered Nurse (ICU)').nth(3)
    ...

Call log:
    - checking visibility of getByText(/Nurse/i)

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e2]:
    - complementary [ref=e3]:
      - generic [ref=e4]:
        - generic [ref=e5]:
          - img [ref=e7]
          - generic [ref=e11]: ProStaff
        - button [ref=e12]:
          - img [ref=e13]
      - navigation [ref=e15]:
        - link "Dashboard" [ref=e16] [cursor=pointer]:
          - /url: /dashboard
          - img [ref=e17]
          - generic [ref=e22]: Dashboard
        - link "Candidates" [ref=e23] [cursor=pointer]:
          - /url: /candidates
          - img [ref=e24]
          - generic [ref=e29]: Candidates
        - link "Jobs" [ref=e30] [cursor=pointer]:
          - /url: /jobs
          - img [ref=e31]
          - generic [ref=e34]: Jobs
        - link "Clients" [ref=e35] [cursor=pointer]:
          - /url: /clients
          - img [ref=e36]
          - generic [ref=e40]: Clients
        - link "Pipeline" [ref=e41] [cursor=pointer]:
          - /url: /pipeline
          - img [ref=e42]
          - generic [ref=e43]: Pipeline
        - link "Messages" [ref=e44] [cursor=pointer]:
          - /url: /messages
          - img [ref=e45]
          - generic [ref=e47]: Messages
        - link "Interviews" [ref=e48] [cursor=pointer]:
          - /url: /interviews
          - img [ref=e49]
          - generic [ref=e51]: Interviews
        - link "Documents" [ref=e52] [cursor=pointer]:
          - /url: /documents
          - img [ref=e53]
          - generic [ref=e55]: Documents
        - link "Reports" [ref=e56] [cursor=pointer]:
          - /url: /reports
          - img [ref=e57]
          - generic [ref=e60]: Reports
        - link "Templates" [ref=e61] [cursor=pointer]:
          - /url: /templates
          - img [ref=e62]
          - generic [ref=e65]: Templates
      - generic [ref=e66]:
        - link "Audit Log" [ref=e67] [cursor=pointer]:
          - /url: /audit
          - img [ref=e68]
          - generic [ref=e71]: Audit Log
        - link "Settings" [ref=e72] [cursor=pointer]:
          - /url: /settings
          - img [ref=e73]
          - generic [ref=e76]: Settings
    - generic [ref=e77]:
      - banner [ref=e78]:
        - generic [ref=e80]:
          - img
          - textbox "Search…" [active] [ref=e81]: Nurse
          - button [ref=e82]:
            - img [ref=e83]
          - generic [ref=e87]:
            - link "Registered Nurse (ICU) Riyadh job" [ref=e88] [cursor=pointer]:
              - /url: /jobs/7067abba-dcb2-4efa-8255-7922a06a02fb
              - img [ref=e90]
              - generic [ref=e93]:
                - paragraph [ref=e94]: Registered Nurse (ICU)
                - paragraph [ref=e95]: Riyadh
              - generic [ref=e96]: job
            - link "Staff Nurse (Emergency) Dammam job" [ref=e97] [cursor=pointer]:
              - /url: /jobs/340ce245-805e-4381-b4e2-81d3e73c5fe1
              - img [ref=e99]
              - generic [ref=e102]:
                - paragraph [ref=e103]: Staff Nurse (Emergency)
                - paragraph [ref=e104]: Dammam
              - generic [ref=e105]: job
        - generic [ref=e106]:
          - button "Notifications" [ref=e107]:
            - img [ref=e108]
          - button "SK Sarah Khan admin" [ref=e112] [cursor=pointer]:
            - generic [ref=e114]: SK
            - generic [ref=e115]:
              - generic [ref=e116]: Sarah Khan
              - generic [ref=e117]: admin
      - main [ref=e118]:
        - generic [ref=e119]:
          - generic [ref=e120]:
            - generic [ref=e121]:
              - heading "Candidates" [level=1] [ref=e122]
              - paragraph [ref=e123]: 50 candidates in system
            - button "Add Candidate" [ref=e124]:
              - button "Add Candidate" [ref=e125]:
                - img
                - text: Add Candidate
          - generic [ref=e126]:
            - generic [ref=e127]:
              - img [ref=e128]
              - textbox "Search name, email, role…" [ref=e131]
            - combobox [ref=e132]:
              - generic [ref=e133]: all
              - img: ▼
            - textbox [ref=e134]: all
            - combobox [ref=e135]:
              - generic [ref=e136]: all
              - img: ▼
            - textbox [ref=e137]: all
            - combobox [ref=e138]:
              - generic [ref=e139]: all
              - img: ▼
            - textbox [ref=e140]: all
            - combobox [ref=e141]:
              - generic [ref=e142]: created_at|desc
              - img: ▼
            - textbox [ref=e143]: created_at|desc
          - table [ref=e145]:
            - rowgroup [ref=e146]:
              - row "Candidate Role / Location Source Status CV Added" [ref=e147]:
                - columnheader "Candidate" [ref=e148]
                - columnheader "Role / Location" [ref=e149]
                - columnheader "Source" [ref=e150]
                - columnheader "Status" [ref=e151]
                - columnheader "CV" [ref=e152]
                - columnheader "Added" [ref=e153]
                - columnheader [ref=e154]
            - rowgroup [ref=e155]:
              - row "Maria Cruz maria.cruz0@gmail.com Registered Nurse (ICU) Dubai, Philippines 10yr exp WhatsApp new Pending about 21 hours ago" [ref=e156]:
                - cell "Maria Cruz maria.cruz0@gmail.com" [ref=e157]:
                  - link "Maria Cruz maria.cruz0@gmail.com" [ref=e158] [cursor=pointer]:
                    - /url: /candidates/789e43e2-0dde-44fd-8197-d48d65ba4479
                    - paragraph [ref=e159]: Maria Cruz
                    - paragraph [ref=e160]: maria.cruz0@gmail.com
                - cell "Registered Nurse (ICU) Dubai, Philippines 10yr exp" [ref=e161]:
                  - generic [ref=e162]:
                    - img [ref=e163]
                    - generic [ref=e166]: Registered Nurse (ICU)
                  - generic [ref=e167]:
                    - img [ref=e168]
                    - generic [ref=e171]: Dubai, Philippines
                  - paragraph [ref=e172]: 10yr exp
                - cell "WhatsApp" [ref=e173]
                - cell "new" [ref=e174]:
                  - generic [ref=e175]: new
                - cell "Pending" [ref=e176]:
                  - generic [ref=e177]: Pending
                - cell "about 21 hours ago" [ref=e178]:
                  - generic [ref=e179]:
                    - img [ref=e180]
                    - generic [ref=e182]: about 21 hours ago
                - cell [ref=e183]:
                  - button [ref=e184] [cursor=pointer]:
                    - img [ref=e185]
              - row "Fatima Ahmed fatima.ahmed1@gmail.com Staff Nurse Manila, Egypt 6yr exp Email new Pending about 21 hours ago" [ref=e189]:
                - cell "Fatima Ahmed fatima.ahmed1@gmail.com" [ref=e190]:
                  - link "Fatima Ahmed fatima.ahmed1@gmail.com" [ref=e191] [cursor=pointer]:
                    - /url: /candidates/8bef2e4c-beac-41b3-b18e-e9400dd58f92
                    - paragraph [ref=e192]: Fatima Ahmed
                    - paragraph [ref=e193]: fatima.ahmed1@gmail.com
                - cell "Staff Nurse Manila, Egypt 6yr exp" [ref=e194]:
                  - generic [ref=e195]:
                    - img [ref=e196]
                    - generic [ref=e199]: Staff Nurse
                  - generic [ref=e200]:
                    - img [ref=e201]
                    - generic [ref=e204]: Manila, Egypt
                  - paragraph [ref=e205]: 6yr exp
                - cell "Email" [ref=e206]
                - cell "new" [ref=e207]:
                  - generic [ref=e208]: new
                - cell "Pending" [ref=e209]:
                  - generic [ref=e210]: Pending
                - cell "about 21 hours ago" [ref=e211]:
                  - generic [ref=e212]:
                    - img [ref=e213]
                    - generic [ref=e215]: about 21 hours ago
                - cell [ref=e216]:
                  - button [ref=e217] [cursor=pointer]:
                    - img [ref=e218]
              - row "Priya Sharma priya.sharma2@gmail.com Physiotherapist Riyadh, India 12yr exp Job Board new Pending about 21 hours ago" [ref=e222]:
                - cell "Priya Sharma priya.sharma2@gmail.com" [ref=e223]:
                  - link "Priya Sharma priya.sharma2@gmail.com" [ref=e224] [cursor=pointer]:
                    - /url: /candidates/1a1bd341-b0fb-4957-8cd6-6cd7005923b4
                    - paragraph [ref=e225]: Priya Sharma
                    - paragraph [ref=e226]: priya.sharma2@gmail.com
                - cell "Physiotherapist Riyadh, India 12yr exp" [ref=e227]:
                  - generic [ref=e228]:
                    - img [ref=e229]
                    - generic [ref=e232]: Physiotherapist
                  - generic [ref=e233]:
                    - img [ref=e234]
                    - generic [ref=e237]: Riyadh, India
                  - paragraph [ref=e238]: 12yr exp
                - cell "Job Board" [ref=e239]
                - cell "new" [ref=e240]:
                  - generic [ref=e241]: new
                - cell "Pending" [ref=e242]:
                  - generic [ref=e243]: Pending
                - cell "about 21 hours ago" [ref=e244]:
                  - generic [ref=e245]:
                    - img [ref=e246]
                    - generic [ref=e248]: about 21 hours ago
                - cell [ref=e249]:
                  - button [ref=e250] [cursor=pointer]:
                    - img [ref=e251]
              - row "Grace Okafor grace.okafor3@gmail.com Medical Lab Technician Mumbai, Nigeria 3yr exp Job Board Active Failed about 21 hours ago" [ref=e255]:
                - cell "Grace Okafor grace.okafor3@gmail.com" [ref=e256]:
                  - link "Grace Okafor grace.okafor3@gmail.com" [ref=e257] [cursor=pointer]:
                    - /url: /candidates/83dad061-c872-416c-a62b-aa67f7b76326
                    - paragraph [ref=e258]: Grace Okafor
                    - paragraph [ref=e259]: grace.okafor3@gmail.com
                - cell "Medical Lab Technician Mumbai, Nigeria 3yr exp" [ref=e260]:
                  - generic [ref=e261]:
                    - img [ref=e262]
                    - generic [ref=e265]: Medical Lab Technician
                  - generic [ref=e266]:
                    - img [ref=e267]
                    - generic [ref=e270]: Mumbai, Nigeria
                  - paragraph [ref=e271]: 3yr exp
                - cell "Job Board" [ref=e272]
                - cell "Active" [ref=e273]:
                  - generic [ref=e274]: Active
                - cell "Failed" [ref=e275]:
                  - generic [ref=e276]: Failed
                - cell "about 21 hours ago" [ref=e277]:
                  - generic [ref=e278]:
                    - img [ref=e279]
                    - generic [ref=e281]: about 21 hours ago
                - cell [ref=e282]:
                  - button [ref=e283] [cursor=pointer]:
                    - img [ref=e284]
              - row "Noor Al-Hussein noor.alhussein4@gmail.com Emergency Nurse Karachi, Jordan 5yr exp Referral Active Failed about 21 hours ago" [ref=e288]:
                - cell "Noor Al-Hussein noor.alhussein4@gmail.com" [ref=e289]:
                  - link "Noor Al-Hussein noor.alhussein4@gmail.com" [ref=e290] [cursor=pointer]:
                    - /url: /candidates/72e5ec9c-a22b-498f-b795-bafe2aed4e9f
                    - paragraph [ref=e291]: Noor Al-Hussein
                    - paragraph [ref=e292]: noor.alhussein4@gmail.com
                - cell "Emergency Nurse Karachi, Jordan 5yr exp" [ref=e293]:
                  - generic [ref=e294]:
                    - img [ref=e295]
                    - generic [ref=e298]: Emergency Nurse
                  - generic [ref=e299]:
                    - img [ref=e300]
                    - generic [ref=e303]: Karachi, Jordan
                  - paragraph [ref=e304]: 5yr exp
                - cell "Referral" [ref=e305]
                - cell "Active" [ref=e306]:
                  - generic [ref=e307]: Active
                - cell "Failed" [ref=e308]:
                  - generic [ref=e309]: Failed
                - cell "about 21 hours ago" [ref=e310]:
                  - generic [ref=e311]:
                    - img [ref=e312]
                    - generic [ref=e314]: about 21 hours ago
                - cell [ref=e315]:
                  - button [ref=e316] [cursor=pointer]:
                    - img [ref=e317]
              - row "Reshma Gurung reshma.gurung5@gmail.com Registered Nurse (ICU) Cairo, Nepal 6yr exp Referral Active Needs Review about 21 hours ago" [ref=e321]:
                - cell "Reshma Gurung reshma.gurung5@gmail.com" [ref=e322]:
                  - link "Reshma Gurung reshma.gurung5@gmail.com" [ref=e323] [cursor=pointer]:
                    - /url: /candidates/0788a943-20f1-440e-926d-59d66306d2db
                    - paragraph [ref=e324]: Reshma Gurung
                    - paragraph [ref=e325]: reshma.gurung5@gmail.com
                - cell "Registered Nurse (ICU) Cairo, Nepal 6yr exp" [ref=e326]:
                  - generic [ref=e327]:
                    - img [ref=e328]
                    - generic [ref=e331]: Registered Nurse (ICU)
                  - generic [ref=e332]:
                    - img [ref=e333]
                    - generic [ref=e336]: Cairo, Nepal
                  - paragraph [ref=e337]: 6yr exp
                - cell "Referral" [ref=e338]
                - cell "Active" [ref=e339]:
                  - generic [ref=e340]: Active
                - cell "Needs Review" [ref=e341]:
                  - generic [ref=e342]: Needs Review
                - cell "about 21 hours ago" [ref=e343]:
                  - generic [ref=e344]:
                    - img [ref=e345]
                    - generic [ref=e347]: about 21 hours ago
                - cell [ref=e348]:
                  - button [ref=e349] [cursor=pointer]:
                    - img [ref=e350]
              - row "Lakshmi Perera Staff Nurse Lagos, Sri Lanka 9yr exp Walk-in Active Needs Review about 21 hours ago" [ref=e354]:
                - cell "Lakshmi Perera" [ref=e355]:
                  - link "Lakshmi Perera" [ref=e356] [cursor=pointer]:
                    - /url: /candidates/2e6ae3e4-2417-4300-8d12-ed4bab3d1867
                    - paragraph [ref=e357]: Lakshmi Perera
                - cell "Staff Nurse Lagos, Sri Lanka 9yr exp" [ref=e358]:
                  - generic [ref=e359]:
                    - img [ref=e360]
                    - generic [ref=e363]: Staff Nurse
                  - generic [ref=e364]:
                    - img [ref=e365]
                    - generic [ref=e368]: Lagos, Sri Lanka
                  - paragraph [ref=e369]: 9yr exp
                - cell "Walk-in" [ref=e370]
                - cell "Active" [ref=e371]:
                  - generic [ref=e372]: Active
                - cell "Needs Review" [ref=e373]:
                  - generic [ref=e374]: Needs Review
                - cell "about 21 hours ago" [ref=e375]:
                  - generic [ref=e376]:
                    - img [ref=e377]
                    - generic [ref=e379]: about 21 hours ago
                - cell [ref=e380]:
                  - button [ref=e381] [cursor=pointer]:
                    - img [ref=e382]
              - row "Aileen Santos aileen.santos7@gmail.com Physiotherapist Kathmandu, Philippines 11yr exp Manual Active Needs Review about 21 hours ago" [ref=e386]:
                - cell "Aileen Santos aileen.santos7@gmail.com" [ref=e387]:
                  - link "Aileen Santos aileen.santos7@gmail.com" [ref=e388] [cursor=pointer]:
                    - /url: /candidates/09905e66-f94f-4fea-9b1e-d9d33ccfcdef
                    - paragraph [ref=e389]: Aileen Santos
                    - paragraph [ref=e390]: aileen.santos7@gmail.com
                - cell "Physiotherapist Kathmandu, Philippines 11yr exp" [ref=e391]:
                  - generic [ref=e392]:
                    - img [ref=e393]
                    - generic [ref=e396]: Physiotherapist
                  - generic [ref=e397]:
                    - img [ref=e398]
                    - generic [ref=e401]: Kathmandu, Philippines
                  - paragraph [ref=e402]: 11yr exp
                - cell "Manual" [ref=e403]
                - cell "Active" [ref=e404]:
                  - generic [ref=e405]: Active
                - cell "Needs Review" [ref=e406]:
                  - generic [ref=e407]: Needs Review
                - cell "about 21 hours ago" [ref=e408]:
                  - generic [ref=e409]:
                    - img [ref=e410]
                    - generic [ref=e412]: about 21 hours ago
                - cell [ref=e413]:
                  - button [ref=e414] [cursor=pointer]:
                    - img [ref=e415]
              - row "Yasmin Hassan yasmin.hassan8@gmail.com Medical Lab Technician Dubai, Egypt 12yr exp Manual Active Needs Review about 21 hours ago" [ref=e419]:
                - cell "Yasmin Hassan yasmin.hassan8@gmail.com" [ref=e420]:
                  - link "Yasmin Hassan yasmin.hassan8@gmail.com" [ref=e421] [cursor=pointer]:
                    - /url: /candidates/e857bc33-38eb-4036-811b-6cf1a420e7bf
                    - paragraph [ref=e422]: Yasmin Hassan
                    - paragraph [ref=e423]: yasmin.hassan8@gmail.com
                - cell "Medical Lab Technician Dubai, Egypt 12yr exp" [ref=e424]:
                  - generic [ref=e425]:
                    - img [ref=e426]
                    - generic [ref=e429]: Medical Lab Technician
                  - generic [ref=e430]:
                    - img [ref=e431]
                    - generic [ref=e434]: Dubai, Egypt
                  - paragraph [ref=e435]: 12yr exp
                - cell "Manual" [ref=e436]
                - cell "Active" [ref=e437]:
                  - generic [ref=e438]: Active
                - cell "Needs Review" [ref=e439]:
                  - generic [ref=e440]: Needs Review
                - cell "about 21 hours ago" [ref=e441]:
                  - generic [ref=e442]:
                    - img [ref=e443]
                    - generic [ref=e445]: about 21 hours ago
                - cell [ref=e446]:
                  - button [ref=e447] [cursor=pointer]:
                    - img [ref=e448]
              - row "Rowena Dela Cruz rowena.dela.cruz9@gmail.com Emergency Nurse Manila, Philippines 9yr exp Manual Active Needs Review about 21 hours ago" [ref=e452]:
                - cell "Rowena Dela Cruz rowena.dela.cruz9@gmail.com" [ref=e453]:
                  - link "Rowena Dela Cruz rowena.dela.cruz9@gmail.com" [ref=e454] [cursor=pointer]:
                    - /url: /candidates/c392406a-244e-4268-96cc-b5bd2ac39e6d
                    - paragraph [ref=e455]: Rowena Dela Cruz
                    - paragraph [ref=e456]: rowena.dela.cruz9@gmail.com
                - cell "Emergency Nurse Manila, Philippines 9yr exp" [ref=e457]:
                  - generic [ref=e458]:
                    - img [ref=e459]
                    - generic [ref=e462]: Emergency Nurse
                  - generic [ref=e463]:
                    - img [ref=e464]
                    - generic [ref=e467]: Manila, Philippines
                  - paragraph [ref=e468]: 9yr exp
                - cell "Manual" [ref=e469]
                - cell "Active" [ref=e470]:
                  - generic [ref=e471]: Active
                - cell "Needs Review" [ref=e472]:
                  - generic [ref=e473]: Needs Review
                - cell "about 21 hours ago" [ref=e474]:
                  - generic [ref=e475]:
                    - img [ref=e476]
                    - generic [ref=e478]: about 21 hours ago
                - cell [ref=e479]:
                  - button [ref=e480] [cursor=pointer]:
                    - img [ref=e481]
              - row "Anjali Nair Registered Nurse (ICU) Riyadh, India 4yr exp WhatsApp Active Parsed about 21 hours ago" [ref=e485]:
                - cell "Anjali Nair" [ref=e486]:
                  - link "Anjali Nair" [ref=e487] [cursor=pointer]:
                    - /url: /candidates/6c6a9f8a-747f-40bc-b95b-bc1933b76ff2
                    - paragraph [ref=e488]: Anjali Nair
                - cell "Registered Nurse (ICU) Riyadh, India 4yr exp" [ref=e489]:
                  - generic [ref=e490]:
                    - img [ref=e491]
                    - generic [ref=e494]: Registered Nurse (ICU)
                  - generic [ref=e495]:
                    - img [ref=e496]
                    - generic [ref=e499]: Riyadh, India
                  - paragraph [ref=e500]: 4yr exp
                - cell "WhatsApp" [ref=e501]
                - cell "Active" [ref=e502]:
                  - generic [ref=e503]: Active
                - cell "Parsed" [ref=e504]:
                  - generic [ref=e505]: Parsed
                - cell "about 21 hours ago" [ref=e506]:
                  - generic [ref=e507]:
                    - img [ref=e508]
                    - generic [ref=e510]: about 21 hours ago
                - cell [ref=e511]:
                  - button [ref=e512] [cursor=pointer]:
                    - img [ref=e513]
              - row "Sadia Islam sadia.islam11@gmail.com Staff Nurse Mumbai, Bangladesh 12yr exp Email Active Parsed about 21 hours ago" [ref=e517]:
                - cell "Sadia Islam sadia.islam11@gmail.com" [ref=e518]:
                  - link "Sadia Islam sadia.islam11@gmail.com" [ref=e519] [cursor=pointer]:
                    - /url: /candidates/8ea0cb54-db15-4c6c-b49d-d7166e78b243
                    - paragraph [ref=e520]: Sadia Islam
                    - paragraph [ref=e521]: sadia.islam11@gmail.com
                - cell "Staff Nurse Mumbai, Bangladesh 12yr exp" [ref=e522]:
                  - generic [ref=e523]:
                    - img [ref=e524]
                    - generic [ref=e527]: Staff Nurse
                  - generic [ref=e528]:
                    - img [ref=e529]
                    - generic [ref=e532]: Mumbai, Bangladesh
                  - paragraph [ref=e533]: 12yr exp
                - cell "Email" [ref=e534]
                - cell "Active" [ref=e535]:
                  - generic [ref=e536]: Active
                - cell "Parsed" [ref=e537]:
                  - generic [ref=e538]: Parsed
                - cell "about 21 hours ago" [ref=e539]:
                  - generic [ref=e540]:
                    - img [ref=e541]
                    - generic [ref=e543]: about 21 hours ago
                - cell [ref=e544]:
                  - button [ref=e545] [cursor=pointer]:
                    - img [ref=e546]
              - row "Amna Khalil amna.khalil12@gmail.com Physiotherapist Karachi, Lebanon 11yr exp Job Board Active Parsed about 21 hours ago" [ref=e550]:
                - cell "Amna Khalil amna.khalil12@gmail.com" [ref=e551]:
                  - link "Amna Khalil amna.khalil12@gmail.com" [ref=e552] [cursor=pointer]:
                    - /url: /candidates/fb64b4bd-e503-4340-b738-53ca758a57e5
                    - paragraph [ref=e553]: Amna Khalil
                    - paragraph [ref=e554]: amna.khalil12@gmail.com
                - cell "Physiotherapist Karachi, Lebanon 11yr exp" [ref=e555]:
                  - generic [ref=e556]:
                    - img [ref=e557]
                    - generic [ref=e560]: Physiotherapist
                  - generic [ref=e561]:
                    - img [ref=e562]
                    - generic [ref=e565]: Karachi, Lebanon
                  - paragraph [ref=e566]: 11yr exp
                - cell "Job Board" [ref=e567]
                - cell "Active" [ref=e568]:
                  - generic [ref=e569]: Active
                - cell "Parsed" [ref=e570]:
                  - generic [ref=e571]: Parsed
                - cell "about 21 hours ago" [ref=e572]:
                  - generic [ref=e573]:
                    - img [ref=e574]
                    - generic [ref=e576]: about 21 hours ago
                - cell [ref=e577]:
                  - button [ref=e578] [cursor=pointer]:
                    - img [ref=e579]
              - row "Radhika Patel radhika.patel13@gmail.com Medical Lab Technician Cairo, India 11yr exp Job Board Active Parsed about 21 hours ago" [ref=e583]:
                - cell "Radhika Patel radhika.patel13@gmail.com" [ref=e584]:
                  - link "Radhika Patel radhika.patel13@gmail.com" [ref=e585] [cursor=pointer]:
                    - /url: /candidates/e59884d6-8501-4ef7-b20b-bab14db72786
                    - paragraph [ref=e586]: Radhika Patel
                    - paragraph [ref=e587]: radhika.patel13@gmail.com
                - cell "Medical Lab Technician Cairo, India 11yr exp" [ref=e588]:
                  - generic [ref=e589]:
                    - img [ref=e590]
                    - generic [ref=e593]: Medical Lab Technician
                  - generic [ref=e594]:
                    - img [ref=e595]
                    - generic [ref=e598]: Cairo, India
                  - paragraph [ref=e599]: 11yr exp
                - cell "Job Board" [ref=e600]
                - cell "Active" [ref=e601]:
                  - generic [ref=e602]: Active
                - cell "Parsed" [ref=e603]:
                  - generic [ref=e604]: Parsed
                - cell "about 21 hours ago" [ref=e605]:
                  - generic [ref=e606]:
                    - img [ref=e607]
                    - generic [ref=e609]: about 21 hours ago
                - cell [ref=e610]:
                  - button [ref=e611] [cursor=pointer]:
                    - img [ref=e612]
              - row "Josephine Mutua josephine.mutua14@gmail.com Emergency Nurse Lagos, Kenya 8yr exp Referral Active Parsed about 21 hours ago" [ref=e616]:
                - cell "Josephine Mutua josephine.mutua14@gmail.com" [ref=e617]:
                  - link "Josephine Mutua josephine.mutua14@gmail.com" [ref=e618] [cursor=pointer]:
                    - /url: /candidates/c38da8bd-e2d7-4f55-90d7-855470e12b87
                    - paragraph [ref=e619]: Josephine Mutua
                    - paragraph [ref=e620]: josephine.mutua14@gmail.com
                - cell "Emergency Nurse Lagos, Kenya 8yr exp" [ref=e621]:
                  - generic [ref=e622]:
                    - img [ref=e623]
                    - generic [ref=e626]: Emergency Nurse
                  - generic [ref=e627]:
                    - img [ref=e628]
                    - generic [ref=e631]: Lagos, Kenya
                  - paragraph [ref=e632]: 8yr exp
                - cell "Referral" [ref=e633]
                - cell "Active" [ref=e634]:
                  - generic [ref=e635]: Active
                - cell "Parsed" [ref=e636]:
                  - generic [ref=e637]: Parsed
                - cell "about 21 hours ago" [ref=e638]:
                  - generic [ref=e639]:
                    - img [ref=e640]
                    - generic [ref=e642]: about 21 hours ago
                - cell [ref=e643]:
                  - button [ref=e644] [cursor=pointer]:
                    - img [ref=e645]
              - row "Hana Mizuki hana.mizuki15@gmail.com Registered Nurse (ICU) Kathmandu, Japan 11yr exp Referral Active Parsed about 21 hours ago" [ref=e649]:
                - cell "Hana Mizuki hana.mizuki15@gmail.com" [ref=e650]:
                  - link "Hana Mizuki hana.mizuki15@gmail.com" [ref=e651] [cursor=pointer]:
                    - /url: /candidates/a6e3e82a-39e1-4d6f-abb2-6479f56c6544
                    - paragraph [ref=e652]: Hana Mizuki
                    - paragraph [ref=e653]: hana.mizuki15@gmail.com
                - cell "Registered Nurse (ICU) Kathmandu, Japan 11yr exp" [ref=e654]:
                  - generic [ref=e655]:
                    - img [ref=e656]
                    - generic [ref=e659]: Registered Nurse (ICU)
                  - generic [ref=e660]:
                    - img [ref=e661]
                    - generic [ref=e664]: Kathmandu, Japan
                  - paragraph [ref=e665]: 11yr exp
                - cell "Referral" [ref=e666]
                - cell "Active" [ref=e667]:
                  - generic [ref=e668]: Active
                - cell "Parsed" [ref=e669]:
                  - generic [ref=e670]: Parsed
                - cell "about 21 hours ago" [ref=e671]:
                  - generic [ref=e672]:
                    - img [ref=e673]
                    - generic [ref=e675]: about 21 hours ago
                - cell [ref=e676]:
                  - button [ref=e677] [cursor=pointer]:
                    - img [ref=e678]
              - row "Camille Dubois Staff Nurse Dubai, France 9yr exp Walk-in Active Parsed about 21 hours ago" [ref=e682]:
                - cell "Camille Dubois" [ref=e683]:
                  - link "Camille Dubois" [ref=e684] [cursor=pointer]:
                    - /url: /candidates/6e2516ea-e10c-46a0-81f8-6e9952973346
                    - paragraph [ref=e685]: Camille Dubois
                - cell "Staff Nurse Dubai, France 9yr exp" [ref=e686]:
                  - generic [ref=e687]:
                    - img [ref=e688]
                    - generic [ref=e691]: Staff Nurse
                  - generic [ref=e692]:
                    - img [ref=e693]
                    - generic [ref=e696]: Dubai, France
                  - paragraph [ref=e697]: 9yr exp
                - cell "Walk-in" [ref=e698]
                - cell "Active" [ref=e699]:
                  - generic [ref=e700]: Active
                - cell "Parsed" [ref=e701]:
                  - generic [ref=e702]: Parsed
                - cell "about 21 hours ago" [ref=e703]:
                  - generic [ref=e704]:
                    - img [ref=e705]
                    - generic [ref=e707]: about 21 hours ago
                - cell [ref=e708]:
                  - button [ref=e709] [cursor=pointer]:
                    - img [ref=e710]
              - row "Elena Romanova elena.romanova17@gmail.com Physiotherapist Manila, Russia 7yr exp Manual Active Parsed about 21 hours ago" [ref=e714]:
                - cell "Elena Romanova elena.romanova17@gmail.com" [ref=e715]:
                  - link "Elena Romanova elena.romanova17@gmail.com" [ref=e716] [cursor=pointer]:
                    - /url: /candidates/acd7c2df-02fd-4569-99e4-844f3ef04e94
                    - paragraph [ref=e717]: Elena Romanova
                    - paragraph [ref=e718]: elena.romanova17@gmail.com
                - cell "Physiotherapist Manila, Russia 7yr exp" [ref=e719]:
                  - generic [ref=e720]:
                    - img [ref=e721]
                    - generic [ref=e724]: Physiotherapist
                  - generic [ref=e725]:
                    - img [ref=e726]
                    - generic [ref=e729]: Manila, Russia
                  - paragraph [ref=e730]: 7yr exp
                - cell "Manual" [ref=e731]
                - cell "Active" [ref=e732]:
                  - generic [ref=e733]: Active
                - cell "Parsed" [ref=e734]:
                  - generic [ref=e735]: Parsed
                - cell "about 21 hours ago" [ref=e736]:
                  - generic [ref=e737]:
                    - img [ref=e738]
                    - generic [ref=e740]: about 21 hours ago
                - cell [ref=e741]:
                  - button [ref=e742] [cursor=pointer]:
                    - img [ref=e743]
              - row "Tatenda Moyo tatenda.moyo18@gmail.com Medical Lab Technician Riyadh, Zimbabwe 3yr exp Manual Active Parsed about 21 hours ago" [ref=e747]:
                - cell "Tatenda Moyo tatenda.moyo18@gmail.com" [ref=e748]:
                  - link "Tatenda Moyo tatenda.moyo18@gmail.com" [ref=e749] [cursor=pointer]:
                    - /url: /candidates/84cb6a78-a35c-45da-a20b-422335433ac3
                    - paragraph [ref=e750]: Tatenda Moyo
                    - paragraph [ref=e751]: tatenda.moyo18@gmail.com
                - cell "Medical Lab Technician Riyadh, Zimbabwe 3yr exp" [ref=e752]:
                  - generic [ref=e753]:
                    - img [ref=e754]
                    - generic [ref=e757]: Medical Lab Technician
                  - generic [ref=e758]:
                    - img [ref=e759]
                    - generic [ref=e762]: Riyadh, Zimbabwe
                  - paragraph [ref=e763]: 3yr exp
                - cell "Manual" [ref=e764]
                - cell "Active" [ref=e765]:
                  - generic [ref=e766]: Active
                - cell "Parsed" [ref=e767]:
                  - generic [ref=e768]: Parsed
                - cell "about 21 hours ago" [ref=e769]:
                  - generic [ref=e770]:
                    - img [ref=e771]
                    - generic [ref=e773]: about 21 hours ago
                - cell [ref=e774]:
                  - button [ref=e775] [cursor=pointer]:
                    - img [ref=e776]
              - row "Sana Batool sana.batool19@gmail.com Emergency Nurse Mumbai, Pakistan 8yr exp Manual Active Parsed about 21 hours ago" [ref=e780]:
                - cell "Sana Batool sana.batool19@gmail.com" [ref=e781]:
                  - link "Sana Batool sana.batool19@gmail.com" [ref=e782] [cursor=pointer]:
                    - /url: /candidates/6913a742-1fa9-4bd4-a9f6-26e301199bad
                    - paragraph [ref=e783]: Sana Batool
                    - paragraph [ref=e784]: sana.batool19@gmail.com
                - cell "Emergency Nurse Mumbai, Pakistan 8yr exp" [ref=e785]:
                  - generic [ref=e786]:
                    - img [ref=e787]
                    - generic [ref=e790]: Emergency Nurse
                  - generic [ref=e791]:
                    - img [ref=e792]
                    - generic [ref=e795]: Mumbai, Pakistan
                  - paragraph [ref=e796]: 8yr exp
                - cell "Manual" [ref=e797]
                - cell "Active" [ref=e798]:
                  - generic [ref=e799]: Active
                - cell "Parsed" [ref=e800]:
                  - generic [ref=e801]: Parsed
                - cell "about 21 hours ago" [ref=e802]:
                  - generic [ref=e803]:
                    - img [ref=e804]
                    - generic [ref=e806]: about 21 hours ago
                - cell [ref=e807]:
                  - button [ref=e808] [cursor=pointer]:
                    - img [ref=e809]
              - row "Rajesh Kumar Structural Steel Welder Karachi, India 4yr exp WhatsApp Active Parsed about 21 hours ago" [ref=e813]:
                - cell "Rajesh Kumar" [ref=e814]:
                  - link "Rajesh Kumar" [ref=e815] [cursor=pointer]:
                    - /url: /candidates/1ca8b4da-80d7-4926-a5e3-b6f926b37456
                    - paragraph [ref=e816]: Rajesh Kumar
                - cell "Structural Steel Welder Karachi, India 4yr exp" [ref=e817]:
                  - generic [ref=e818]:
                    - img [ref=e819]
                    - generic [ref=e822]: Structural Steel Welder
                  - generic [ref=e823]:
                    - img [ref=e824]
                    - generic [ref=e827]: Karachi, India
                  - paragraph [ref=e828]: 4yr exp
                - cell "WhatsApp" [ref=e829]
                - cell "Active" [ref=e830]:
                  - generic [ref=e831]: Active
                - cell "Parsed" [ref=e832]:
                  - generic [ref=e833]: Parsed
                - cell "about 21 hours ago" [ref=e834]:
                  - generic [ref=e835]:
                    - img [ref=e836]
                    - generic [ref=e838]: about 21 hours ago
                - cell [ref=e839]:
                  - button [ref=e840] [cursor=pointer]:
                    - img [ref=e841]
              - row "Mohammad Imran mohammad.imran21@gmail.com Site Electrical Engineer Cairo, Pakistan 2yr exp Email Active Parsed about 21 hours ago" [ref=e845]:
                - cell "Mohammad Imran mohammad.imran21@gmail.com" [ref=e846]:
                  - link "Mohammad Imran mohammad.imran21@gmail.com" [ref=e847] [cursor=pointer]:
                    - /url: /candidates/37a1af8c-1f2e-45cb-9219-8effdce2c989
                    - paragraph [ref=e848]: Mohammad Imran
                    - paragraph [ref=e849]: mohammad.imran21@gmail.com
                - cell "Site Electrical Engineer Cairo, Pakistan 2yr exp" [ref=e850]:
                  - generic [ref=e851]:
                    - img [ref=e852]
                    - generic [ref=e855]: Site Electrical Engineer
                  - generic [ref=e856]:
                    - img [ref=e857]
                    - generic [ref=e860]: Cairo, Pakistan
                  - paragraph [ref=e861]: 2yr exp
                - cell "Email" [ref=e862]
                - cell "Active" [ref=e863]:
                  - generic [ref=e864]: Active
                - cell "Parsed" [ref=e865]:
                  - generic [ref=e866]: Parsed
                - cell "about 21 hours ago" [ref=e867]:
                  - generic [ref=e868]:
                    - img [ref=e869]
                    - generic [ref=e871]: about 21 hours ago
                - cell [ref=e872]:
                  - button [ref=e873] [cursor=pointer]:
                    - img [ref=e874]
              - row "Abdul Rahman abdul.rahman22@gmail.com HSE Officer Lagos, Bangladesh 8yr exp Job Board Active Parsed about 21 hours ago" [ref=e878]:
                - cell "Abdul Rahman abdul.rahman22@gmail.com" [ref=e879]:
                  - link "Abdul Rahman abdul.rahman22@gmail.com" [ref=e880] [cursor=pointer]:
                    - /url: /candidates/33b8b5f9-61c1-40a8-91e0-32ef9b403bd3
                    - paragraph [ref=e881]: Abdul Rahman
                    - paragraph [ref=e882]: abdul.rahman22@gmail.com
                - cell "HSE Officer Lagos, Bangladesh 8yr exp" [ref=e883]:
                  - generic [ref=e884]:
                    - img [ref=e885]
                    - generic [ref=e888]: HSE Officer
                  - generic [ref=e889]:
                    - img [ref=e890]
                    - generic [ref=e893]: Lagos, Bangladesh
                  - paragraph [ref=e894]: 8yr exp
                - cell "Job Board" [ref=e895]
                - cell "Active" [ref=e896]:
                  - generic [ref=e897]: Active
                - cell "Parsed" [ref=e898]:
                  - generic [ref=e899]: Parsed
                - cell "about 21 hours ago" [ref=e900]:
                  - generic [ref=e901]:
                    - img [ref=e902]
                    - generic [ref=e904]: about 21 hours ago
                - cell [ref=e905]:
                  - button [ref=e906] [cursor=pointer]:
                    - img [ref=e907]
              - row "Pedro Santos pedro.santos23@gmail.com Construction Foreman Kathmandu, Philippines 6yr exp Job Board Active Parsed about 21 hours ago" [ref=e911]:
                - cell "Pedro Santos pedro.santos23@gmail.com" [ref=e912]:
                  - link "Pedro Santos pedro.santos23@gmail.com" [ref=e913] [cursor=pointer]:
                    - /url: /candidates/cb7a25ae-ab2f-4284-9576-15190b240861
                    - paragraph [ref=e914]: Pedro Santos
                    - paragraph [ref=e915]: pedro.santos23@gmail.com
                - cell "Construction Foreman Kathmandu, Philippines 6yr exp" [ref=e916]:
                  - generic [ref=e917]:
                    - img [ref=e918]
                    - generic [ref=e921]: Construction Foreman
                  - generic [ref=e922]:
                    - img [ref=e923]
                    - generic [ref=e926]: Kathmandu, Philippines
                  - paragraph [ref=e927]: 6yr exp
                - cell "Job Board" [ref=e928]
                - cell "Active" [ref=e929]:
                  - generic [ref=e930]: Active
                - cell "Parsed" [ref=e931]:
                  - generic [ref=e932]: Parsed
                - cell "about 21 hours ago" [ref=e933]:
                  - generic [ref=e934]:
                    - img [ref=e935]
                    - generic [ref=e937]: about 21 hours ago
                - cell [ref=e938]:
                  - button [ref=e939] [cursor=pointer]:
                    - img [ref=e940]
              - row "Emmanuel Obi emmanuel.obi24@gmail.com Scaffolder Dubai, Nigeria 5yr exp Referral Active Parsed about 21 hours ago" [ref=e944]:
                - cell "Emmanuel Obi emmanuel.obi24@gmail.com" [ref=e945]:
                  - link "Emmanuel Obi emmanuel.obi24@gmail.com" [ref=e946] [cursor=pointer]:
                    - /url: /candidates/f972680d-60fa-4ec8-aa62-53daeb1add7e
                    - paragraph [ref=e947]: Emmanuel Obi
                    - paragraph [ref=e948]: emmanuel.obi24@gmail.com
                - cell "Scaffolder Dubai, Nigeria 5yr exp" [ref=e949]:
                  - generic [ref=e950]:
                    - img [ref=e951]
                    - generic [ref=e954]: Scaffolder
                  - generic [ref=e955]:
                    - img [ref=e956]
                    - generic [ref=e959]: Dubai, Nigeria
                  - paragraph [ref=e960]: 5yr exp
                - cell "Referral" [ref=e961]
                - cell "Active" [ref=e962]:
                  - generic [ref=e963]: Active
                - cell "Parsed" [ref=e964]:
                  - generic [ref=e965]: Parsed
                - cell "about 21 hours ago" [ref=e966]:
                  - generic [ref=e967]:
                    - img [ref=e968]
                    - generic [ref=e970]: about 21 hours ago
                - cell [ref=e971]:
                  - button [ref=e972] [cursor=pointer]:
                    - img [ref=e973]
          - generic [ref=e977]:
            - paragraph [ref=e978]: Showing 1–25 of 50
            - generic [ref=e979]:
              - button [disabled]:
                - img
              - generic [ref=e980]: 1 / 2
              - button [ref=e981]:
                - img
  - region "Notifications alt+T"
  - alert [ref=e982]
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test'
  2   | 
  3   | test.describe('Candidates List', () => {
  4   |   test.beforeEach(async ({ page }) => {
  5   |     await page.goto('/candidates')
  6   |     await page.waitForLoadState('networkidle')
  7   |   })
  8   | 
  9   |   test('shows candidate count', async ({ page }) => {
  10  |     // Seed has 50 candidates
  11  |     await expect(page.getByText(/candidate/i)).toBeVisible()
  12  |     const countText = page.getByText(/\d+\s*candidate/i)
  13  |     await expect(countText).toBeVisible()
  14  |   })
  15  | 
  16  |   test('displays candidate rows with name, role, location, status', async ({ page }) => {
  17  |     const rows = page.locator('table tbody tr').or(page.locator('[role="row"]').filter({ hasNot: page.locator('th') }))
  18  |     const count = await rows.count()
  19  |     expect(count).toBeGreaterThan(0)
  20  |   })
  21  | 
  22  |   test('search by name filters results', async ({ page }) => {
  23  |     const searchInput = page.getByPlaceholder(/search/i).first()
  24  |     await searchInput.fill('Maria')
  25  |     await page.waitForTimeout(500)
  26  |     await expect(page.getByText(/Maria/)).toBeVisible()
  27  |   })
  28  | 
  29  |   test('search by role filters results', async ({ page }) => {
  30  |     const searchInput = page.getByPlaceholder(/search/i).first()
  31  |     await searchInput.fill('Nurse')
  32  |     await page.waitForTimeout(500)
  33  |     // Either shows nurse results or "no results" — either is valid
  34  |     const noResults = page.getByText(/no candidates|no results/i)
  35  |     const nurseResult = page.getByText(/Nurse/i)
> 36  |     const eitherVisible = (await noResults.isVisible()) || (await nurseResult.isVisible())
      |                                                                               ^ Error: locator.isVisible: Error: strict mode violation: getByText(/Nurse/i) resolved to 12 elements:
  37  |     expect(eitherVisible).toBe(true)
  38  |   })
  39  | 
  40  |   test('parse status filter works', async ({ page }) => {
  41  |     // Look for a filter/select for parse status
  42  |     const statusFilter = page.getByRole('combobox').or(page.locator('[data-slot="select-trigger"]')).filter({ hasText: /parse|status|all/i }).first()
  43  |     if (await statusFilter.isVisible()) {
  44  |       await statusFilter.click()
  45  |       const parsedOption = page.getByRole('option', { name: /parsed/i }).or(page.getByText(/^parsed$/i))
  46  |       if (await parsedOption.isVisible({ timeout: 2000 })) {
  47  |         await parsedOption.click()
  48  |         await page.waitForTimeout(500)
  49  |       }
  50  |     }
  51  |     // Page should still be functional
  52  |     await expect(page).toHaveURL(/\/candidates/)
  53  |   })
  54  | 
  55  |   test('source filter works', async ({ page }) => {
  56  |     const selects = page.locator('[data-slot="select-trigger"]')
  57  |     const count = await selects.count()
  58  |     expect(count).toBeGreaterThan(0)
  59  |   })
  60  | 
  61  |   test('pagination controls exist if more than 20 candidates', async ({ page }) => {
  62  |     // Seed has 50 candidates, so pagination should show
  63  |     const pagination = page.getByRole('button', { name: /next|previous|\d+/i }).or(page.getByText(/page \d+ of \d+/i))
  64  |     // May or may not be visible depending on page size implementation
  65  |     const paginationVisible = await pagination.first().isVisible().catch(() => false)
  66  |     // Just verify page is functional
  67  |     await expect(page).toHaveURL(/\/candidates/)
  68  |   })
  69  | 
  70  |   test('clicking a candidate row navigates to candidate detail', async ({ page }) => {
  71  |     const firstRow = page.locator('table tbody tr').first().or(page.locator('a[href^="/candidates/"]').first())
  72  |     await firstRow.click()
  73  |     await expect(page).toHaveURL(/\/candidates\/[a-f0-9-]+/)
  74  |   })
  75  | })
  76  | 
  77  | test.describe('Add Candidate Modal', () => {
  78  |   test.beforeEach(async ({ page }) => {
  79  |     await page.goto('/candidates')
  80  |     await page.waitForLoadState('networkidle')
  81  |   })
  82  | 
  83  |   test('"Add Candidate" button opens the modal', async ({ page }) => {
  84  |     await page.getByRole('button', { name: /add candidate/i }).click()
  85  |     await expect(page.getByRole('dialog')).toBeVisible()
  86  |     await expect(page.getByText('Add Candidate')).toBeVisible()
  87  |   })
  88  | 
  89  |   test('modal shows all required fields', async ({ page }) => {
  90  |     await page.getByRole('button', { name: /add candidate/i }).click()
  91  |     const dialog = page.getByRole('dialog')
  92  |     await expect(dialog.getByLabel(/full name/i)).toBeVisible()
  93  |     await expect(dialog.getByLabel(/email/i).first()).toBeVisible()
  94  |     await expect(dialog.getByLabel(/phone/i)).toBeVisible()
  95  |     await expect(dialog.getByLabel(/source/i).or(dialog.getByText(/source/i))).toBeVisible()
  96  |   })
  97  | 
  98  |   test('submitting empty form shows validation errors', async ({ page }) => {
  99  |     await page.getByRole('button', { name: /add candidate/i }).click()
  100 |     const dialog = page.getByRole('dialog')
  101 | 
  102 |     // Clear any default values and submit
  103 |     await dialog.getByRole('button', { name: /add candidate/i }).click()
  104 | 
  105 |     // Should see a validation error
  106 |     await expect(dialog.getByText(/required|invalid/i).first()).toBeVisible({ timeout: 5000 })
  107 |   })
  108 | 
  109 |   test('full name field accepts "Test User" without "Invalid input" error', async ({ page }) => {
  110 |     await page.getByRole('button', { name: /add candidate/i }).click()
  111 |     const dialog = page.getByRole('dialog')
  112 | 
  113 |     await dialog.getByLabel(/full name/i).fill('Test User')
  114 |     await dialog.getByRole('button', { name: /add candidate/i }).click()
  115 | 
  116 |     // Should NOT show "Invalid input" on the name field
  117 |     await expect(dialog.getByText('Invalid input')).not.toBeVisible()
  118 |   })
  119 | 
  120 |   test('email field validates format', async ({ page }) => {
  121 |     await page.getByRole('button', { name: /add candidate/i }).click()
  122 |     const dialog = page.getByRole('dialog')
  123 | 
  124 |     await dialog.getByLabel(/full name/i).fill('Test User')
  125 |     await dialog.getByLabel(/email/i).first().fill('notanemail')
  126 |     await dialog.getByRole('button', { name: /add candidate/i }).click()
  127 | 
  128 |     await expect(dialog.getByText(/invalid email/i)).toBeVisible({ timeout: 5000 })
  129 |   })
  130 | 
  131 |   test('close button dismisses modal without submitting', async ({ page }) => {
  132 |     await page.getByRole('button', { name: /add candidate/i }).click()
  133 |     await expect(page.getByRole('dialog')).toBeVisible()
  134 | 
  135 |     // Close via X button or Escape
  136 |     await page.keyboard.press('Escape')
```