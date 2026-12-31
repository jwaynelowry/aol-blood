# Message real friends

The built-in buddies are scripted. To message real people, you and your friends join the same **relay**: a small server, also written in Blood, that passes Instant Messages between your copies of the app. Anyone can run one.

## Join a relay

You need two things from the person who runs it: the relay's address and an invite code.

1. Sign on, then open **People**, **Real People...**
2. Enter the address, the invite code and the screen name you want. Click **Join**.
3. Type a friend's screen name and click **Add Buddy**. You can chat once they accept.

Click **Show Account Key** and save the key somewhere safe. It is the only way to use the same screen name on another computer. Anyone who has it can sign on as you.

## Run a relay

```sh
./build.sh
./aol_relay
```

In a second terminal, make one invite code for each friend. Each code works once:

```sh
./aol_relay invite
```

The relay only listens on your own computer until you connect it to something:

- **Tailscale (easiest for friends):** put everyone on the same tailnet and run `tailscale serve --bg 1999`. It prints the https address to share.
- **Your own domain:** put an https proxy in front of it. With [Caddy](https://caddyserver.com):

  ```
  relay.example.com {
      reverse_proxy 127.0.0.1:1999
  }
  ```

- **Home network only:** start it with `RELAY_OPEN=1 ./aol_relay` and share `http://` plus your computer's address and `:1999`. Messages cross your network unencrypted, so only do this on a network you trust.

On the internet, the app refuses relays that do not use https.

**Never put `aol_blood` itself on the internet.** It has no login, and it holds your mailbox and any chat API keys. The relay is a separate program for exactly this reason.

| Command | What it does |
|---|---|
| `./aol_relay` | Runs the relay |
| `./aol_relay invite 5` | Makes five invite codes |
| `./aol_relay reports` | Shows what members reported |
| `./aol_relay ban NAME` | Locks a member out at once. `unban NAME` undoes it. |

| Variable | Default | Meaning |
|---|---|---|
| `RELAY_PORT` | `1999` | Port |
| `RELAY_DATA` | `relay-data` | Where accounts, invites, reports and bans are kept |
| `RELAY_OPEN` | off | Set to `1` to listen on all networks |

If you run a relay, you are responsible for it. Start with people you know, read the reports, and keep it up to date.

## Try it alone

Run the relay and two copies of the app, then open each one in its own browser window:

```sh
./aol_relay
AOL_PORT=1998 ./aol_blood
AOL_PORT=2000 AOL_DATA=data2/state.json ./aol_blood
```

Make two invites, and use `http://127.0.0.1:1999` as the address in both.

## Privacy

- **Not end-to-end encrypted.** The person running the relay could change it to read messages. Join one you trust.
- **Messages are not saved.** The relay keeps each one in memory until your page confirms it was shown, then forgets it. A restart loses anything still waiting. A report is the exception: it includes up to the last ten messages of that conversation.
- **What is saved:** screen names, buddy lists, requests, blocks, and a hash of each account key. Never the key.
- **Buddies only.** Nobody can message you until you accept them. If you block someone, they see you as signed off and are not told.
- **Your key** is saved on your computer in `data/relay.json`, readable only by your user account.
- **Deleting your account** removes you from everyone's lists. The name is retired so nobody can pose as you.

## Limits

Messages are up to 1,000 characters (fewer with emoji) and take about two seconds to arrive. Both people must be signed on. Each member has a request budget, so one person cannot flood the relay.
