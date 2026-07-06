# Optimizing-XJTLU
优化校园生活


## LMC_myCourses.js

A [Tampermonkey](https://www.tampermonkey.net/) script that makes the "My Courses" interface more hilarious.

[Script](LMC_myCourses.js)
| Before | After |
| :---: | :---: |
|![](./demo/LMC/myCourses/image.png)|![](./demo/LMC/myCourses/LMC_myCourses.gif) |

## Network issues

### Access school online service (mailbox, LMC...) via campus network with a local proxy

Ensure that all queries for `*.xjtlu.edu.cn` are routed through a LAN DNS server while connected to the campus network.

For Windows users, you can obtain the LAN DNS address/ip by running `nslookup` in the CMD.

Then add a DNS mapping rule into your proxy application.

## Windows OS Tips

### Sign in Onedrive with a system proxy on

```powershell
CheckNetIsolation.exe LoopbackExempt -a -n="Microsoft.AAD.BrokerPlugin_cw5n1h2txyewy"
```

## Ubuntu (Linux) OS Tips

### Use Campus Onedrive on Linux via rclone

Why is it difficult:
- Linux has no official OneDrive client.
- Some third-party clients may ask for admin permission from the school.

This path worked for me:

1. Log in to your XJTLU Microsoft account in the default browser.
2. Log in to the same account in [Microsoft Authenticator](https://www.microsoft.com/en-us/security/mobile-authenticator-app) on your phone.
3. Register the phone as a trusted device if Microsoft asks.
4. Install [Rclone Manager](https://github.com/Zarestia-Dev/rclone-manager). I used the Flatpak version.
5. Create a new OneDrive remote in Rclone Manager.
6. Let it open the Microsoft login page in the browser.
7. Approve the login in Microsoft Authenticator.
8. Choose a local mount path.
9. Mount the remote.

After that, OneDrive works like a network drive.

It is not a full offline sync.

Avoid editing the same file on multiple devices at the same time.

If you prefer command line rclone, the remote should look like:

```text
XJTLU:
type = onedrive
```

Mount example:

```bash
mkdir -p ~/OneDrive-XJTLU
rclone mount XJTLU: ~/OneDrive-XJTLU --vfs-cache-mode full
```

Unmount:

```bash
fusermount3 -u ~/OneDrive-XJTLU
```
