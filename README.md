# Reading Room

A prototype for contributor-controlled AI access to public interviews.

`GET /interview` returns the full interview. `GET /quotes?client=fieldwork&use=assistant` returns only approved answers, each with attribution, a source link and a consent version. Withdrawal takes effect on the next request.

![Contributor controls for two interview answers](preview.png)

### Run locally

Node.js 22+, zero dependencies.

```sh
node --test
node server.mjs
```

Open [localhost:3030](http://127.0.0.1:3030), withdraw access and select **View JSON**.

Fictional data. Client identity is simulated. Permissions reset on restart.
