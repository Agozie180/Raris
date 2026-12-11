# Raris judge guide

Raris lets a treasury owner delegate research and buy order placement on Gno.land. You can check the mainnet deployment and walk through the recorded Onyx trade without a wallet.

## Verify the mainnet deployment

Raris v2 uses `gnoland-1` and the RPC at `https://rpc.gno.land`. Check for package status `live`, then open the realm page. The README includes the package path, upload transaction, and read-only commands. [Mainnet realm](https://gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2) · [Activation status](https://gpas.gno.land/?path=gno.land%2Fr%2Fg1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2%2Fraris%2Fv2) · [Deployment details](README.md#mainnet-deployment)

## Inspect the recorded Onyx demo

1. Check the delegated treasury's research budget and owner approval threshold. [Delegated treasury on Onyx](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:treasury/g1nyx87fyrfdh2hmd69ywaaw7ac4avqa3d2907tu)
2. Check that run 2 screened out the high-yield candidate, recommended tUSD, and spent 50,000 ugnot on five reports. [Research run 2](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:run/2)
3. Check that order 4 links to run 2, records owner approval, and bought 0.1 tUSD for 0.100554 wGNOT. [Filled order 4](https://onyx.testnets.gno.land/r/g1z5h6r0fcx4wfd4ueky9d09alg5ljehfhtgl7z2/raris/v2:order/4)

## Run the dashboard locally

You need Python 3, a browser, and an internet connection.

1. Clone Raris with Git and enter its directory. If you already have the repository, open a terminal in the repository root and skip to step 2.

   ```sh
   git clone https://github.com/Agozie180/Raris.git
   cd Raris
   ```

2. Start the dashboard from the repository root.

   ```sh
   python -m http.server 4173 --bind 127.0.0.1 --directory web
   ```

   Use `python3` or `py -3` in place of `python` if that is how you launch Python 3.

3. Keep the server running and open the dashboard link in your browser. It reads Onyx and preselects the treasury from the demo. [Open the local dashboard](http://127.0.0.1:4173/?wallet=g1nyx87fyrfdh2hmd69ywaaw7ac4avqa3d2907tu)
4. In **Research**, open **Run #2** and select **Download receipts CSV**. In **Orders**, open **Order #4** to see the fill, the owner's approval, and the linked research run.

Press `Ctrl+C` in the terminal to stop the dashboard.

## Optional verification

- Run the realm tests with Gno v1.8.1 on Linux or WSL. [Test instructions](README.md#test)
- Reproduce the delegated buy using three funded Onyx testnet wallets. [Three-wallet walkthrough](docs/onyx-delegated-run.md)
