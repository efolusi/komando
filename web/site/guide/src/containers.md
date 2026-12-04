> The Containers tab only reads today. Restarting, stopping and starting a container are not in the app yet. {coming:held-screens}

A server that runs Docker has a **Containers** tab. It lists the containers, shows each one's state and logs. A server without Docker has no Containers tab.

## See the containers

1. Open the server and click the **Containers** tab.
2. Click a container. On the right: its state, ports, when it was created, CPU and memory, its ID, and its last 200 log lines, newest at the bottom. **Refresh** reads again.

Chips filter the list: **All**, **Running**, **Stopped**, and **Restarting** with a count while a container keeps restarting. The container's ⋯ holds **Copy Name** and **Copy ID**.

{shot:containers/containers|The Containers tab on web-1, with shop-api selected and its log lines.}

## Restart, stop or start a container

Restart, Stop and Start are not in the app yet: the container's page says "Start, Stop and Restart: Not in this version of komando." Run them on the command line (see below). {coming:held-screens}

## Images and free space

Choose **Images** above the list to see the images stored on the server, their size, and which container uses each one.

The ⋯ above the list holds **Free Up Space…**. It shows what would go (stopped containers, images without a name, build cache) and how much it frees. Nothing is deleted: the sheet says "Freeing it: Not in this version of komando." Volumes and the data in them always stay.

## If something goes wrong

- "Docker would not let deploy in": the login user is not allowed to use Docker. The banner says "Ask whoever runs web-1 to give deploy access to Docker."
- komando failed: a red banner with its message and **Try Again**.

## On the command line

`komando snippet exec docker-ps web-1` lists the running containers and `komando snippet exec docker-logs web-1 --var container=api` reads one's log; compose, restarts and clean-up run through `komando host ssh exec web-1 -- docker ...`.
