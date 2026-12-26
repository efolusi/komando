Anything that is not a server is a connection: a database, a cache, a storage bucket, a cluster, a container registry or a message queue. A VPN is added the same way; see [VPNs](docs:desktop/vpn).

## Add a connection

1. Click **Add** (⌘N). On a kind's page, such as Databases, the button is in the header. On an empty Home, click **Add something else**.
2. "What do you want to add?" shows eight cards: **Host**, **Database**, **Cache**, **Storage**, **Cluster**, **Registry**, **Queue** and **VPN**. Click one other than Host.
3. The form opens with that family chosen, such as "Add PostgreSQL". The **Kind** menu lists that family's kinds first, so a wrong pick is one menu away.
4. **Connection name**: a short name with no spaces, such as `staging-db`.
5. Under **Connection String**, paste the address, such as `postgres://app@db.internal:5432/app`, without the password. Or switch to **Individual Fields** and fill in host, port, user and database one by one.
6. **Password**: it has its own field and is stored encrypted as `credential:staging-db-pass`. It never overwrites a secret you already have: if that name is taken, Komando picks the next free one (`credential:staging-db-pass-2`). A kind with no password, such as SQLite or Memcached, shows none. S3 and SQS ask for a **Secret access key**.
7. Optional: **Groups**, **Reach through a server or VPN** (for a database you can only reach through a server), and **Protected** (for production).
8. Click **Save Connection** (⌘↩).

Komando says "staging-db is in the inventory.", then "Testing the connection…", then "Connected". Click **Open staging-db** to open it as a tab, or **Close**.

**Save Connection** stays dimmed until the name has no spaces and the address has `://`.

{shot:new-connection|The New Connection form for PostgreSQL: Kind, Connection name, Connection String and Password.}

### Kinds with a form of their own

Some kinds have no ready-made form. Komando then builds one from what Komando says that kind needs: the required fields first, then **More options**, folded. A kind whose login opens your browser says so before you save.

### If the test fails

The connection is saved anyway, and a red banner shows Komando's message and a hint.

- A wrong password: open **Vault**, right-click `credential:staging-db-pass`, choose **Replace Value…** and save the right one. Changing it inside **Edit…** is coming soon. {coming:edit-login}
- A wrong host, port, user or database: right-click the connection on its page (**Databases**, **Caches** and so on), choose **Edit…**, and fix it there.

Then open the connection and click **Test** (⇧⌘T).

## Import connections you already have

Click **Add** (⌘N) and, under "Or import what you already have", pick a source: **.pgpass…** (PostgreSQL databases and their passwords), **my.cnf…** (MySQL and MariaDB), **.env…** (database, cache and storage addresses from a .env file; click **Choose a .env File…** first), **kubeconfig…** (one connection per cluster context), **Docker…** (registries you are logged in to), **DBeaver…**, **AWS…** (an S3 connection for each bucket), **rclone…** or **FileZilla…**.

Komando lists what it would add first and adds nothing until you click **Import**. Databases from DBeaver arrive without passwords: add them on [Vault](docs:desktop/vault#a-missing-password).

## Look at storage, a cluster, a registry or a queue

Open **Storage**, **Clusters**, **Registries** or **Queues** in the sidebar, then the row. It opens as a tab with its kind and address in the header and **Quick checks** that read and change nothing. Click one and its answer appears in place.

- **Storage**: **Files** opens the bucket in the [Files](docs:desktop/files) place.
- **Cluster** (Kubernetes or Docker Swarm): the checks **Status**, **Pods**, **Deployments** and **Events**, and the tab of a pod or deployment with its status, events and **Logs**, are coming soon. {coming:held-screens}
- **Registry**: **Repositories**.
- **Queue** (Kafka, RabbitMQ, NATS JetStream, Amazon SQS, Google Pub/Sub): list the topics or queues, pick one, and click **Peek** to read the newest messages without removing them. On RabbitMQ, SQS and Pub/Sub a look can count as a delivery; the sentence beside Peek says how.

Buttons to upload to a bucket, restart a deployment or send a message are coming soon. {coming:connection-changes} Today, use ⌘K, then **Run a Command…**, for example `storage list assets`.

Databases and caches have their own tabs: see [Databases](docs:desktop/databases) and [Caches](docs:desktop/caches).

## On the command line

`komando database postgres add NAME URL` adds a database, and `komando test NAME` checks it. Caches, queues, storage, clusters and registries add the same way: `komando TYPE PROVIDER add NAME URL`, such as `komando cache redis add` or `komando queue kafka add`.
