# Put Padeformance online with Vercel

Vercel is the service that runs the website. It is free, and no key is needed: the chat shows prepared answers. The live coach runs in the Claude copy of the app, which uses the Claude account of the person who opens it.

## Part 1: put the app online

1. **Make one small change yourself on GitHub.** Open `README.md` in the repository, press the pencil, write your name after `Owner:` at the bottom, and press "Commit changes" (save).
   Why: on the free Vercel plan (Hobby), a private repository is only deployed when the newest commit (saved change) was made by the owner of the Vercel account. The code was uploaded by Claude, so your own commit must be the newest one.
2. Open https://vercel.com/new and sign in with your GitHub account (`mattghaly`).
3. Find `padel-coach-demo` and press **Import**. If it is not in the list, press the link to change the GitHub permissions and allow this repository.
4. Leave all settings as they are. Vercel recognises Next.js (the framework of the app) by itself.
5. Press **Deploy**. When it is ready, open the link that Vercel shows.

## Part 2 (optional, paid): live chat on the website too

An API key is a private code that lets the app use the Claude model. It is paid separately from a Claude subscription.

1. Open https://platform.claude.com, create an account, add a small credit and set a low monthly spending limit.
2. Create an API key and copy it. Never put it in the code, in GitHub or in a chat.
3. In Vercel, open the project, then **Settings**, then **Environment Variables**. Add:
   - Name: `ANTHROPIC_API_KEY`
   - Value: your key
4. Open **Deployments**, press the three dots next to the newest one, and press **Redeploy**. A new key only works after a redeploy.
5. Open "Ask the coach" and send one question.

**Good to know:** anyone who has the link can use the chat, and you pay for it. The app allows only a limited number of questions per minute, but this is a simple brake, not full protection. Keep the spending limit low, and delete the key when the demo is over.

## If something goes wrong

| What you see | What to do |
|---|---|
| "Deployment was blocked", with words about the commit author | Do step 1 of Part 1 again. After any later change by Claude, make a small change yourself. You can also make the repository public. |
| The chat still says "Prepared answers" after you added a key | The name must be exactly `ANTHROPIC_API_KEY`. Then redeploy. |
| "The API key was not accepted" | Copy the key again, without spaces. Then redeploy. |
| "The AI service refused the request" | Check your credit. |

## Use it on your laptop without internet

Install Node.js (the program that runs the app, version 22 or newer) from https://nodejs.org. Then, once with internet, in the project folder:

    npm install
    npm run build

After that, this works without internet. Open http://localhost:3000 in the browser:

    npm start

The live chat needs internet and a key. The prepared answers and everything else do not.
