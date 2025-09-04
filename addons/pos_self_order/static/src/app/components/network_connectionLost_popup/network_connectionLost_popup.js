import { Component, onMounted, onWillUnmount, useState } from "@odoo/owl";
import { browser } from "@web/core/browser/browser";

export class NetworkConnectionLostPopup extends Component {
    static template = "pos_self_order.NetworkConnectionLostPopup";
    static props = ["close"];

    setup() {
        this.state = useState({
            time: 5,
            online: navigator.onLine,
            retrying: false,
        });

        const resetTimer = () => {
            this.state.time = 5;
            this.state.retrying = false;
        };

        onMounted(() => {
            this.interval = setInterval(() => {
                if (!this.state.online && !this.state.retrying) {
                    this.state.time -= 1;
                    if (this.state.time === 0) {
                        // show loader for 1 second
                        this.state.retrying = true;
                        setTimeout(() => {
                            resetTimer();
                        }, 1000);
                    }
                }
            }, 1000);

            browser.addEventListener("online", this.setOnline);
            browser.addEventListener("offline", this.setOffline);
        });

        onWillUnmount(() => {
            clearInterval(this.interval);
        });

        this.setOnline = () => {
            this.state.online = true;
            setTimeout(() => {
                this.props.close();
            }, 2000);
        };

        this.setOffline = () => {
            this.state.online = false;
            resetTimer();
        };
    }
}
