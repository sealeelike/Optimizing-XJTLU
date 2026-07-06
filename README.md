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
