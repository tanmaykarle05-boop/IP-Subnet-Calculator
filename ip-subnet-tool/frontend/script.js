// Core IP Subnet Calculator Logic
class IPSubnetCalculator {
  static ipToBinary(ip) {
    return ip
      .split(".")
      .map((octet) => parseInt(octet).toString(2).padStart(8, "0"))
      .join(".");
  }

  static cidrToMask(cidr) {
    const mask = Array(4).fill(0);
    for (let i = 0; i < cidr; i++) {
      mask[Math.floor(i / 8)] |= 1 << (7 - (i % 8));
    }
    return mask.join(".");
  }

  static maskToCidr(mask) {
    return mask.split(".").reduce((cidr, octet) => {
      return cidr + (parseInt(octet).toString(2).match(/1/g) || []).length;
    }, 0);
  }

  static calculate(ipCidr) {
    try {
      let ip, cidr;

      if (ipCidr.includes("/")) {
        [ip, cidr] = ipCidr.split("/");
        if (cidr.includes(".")) {
          cidr = this.maskToCidr(cidr);
        } else {
          cidr = parseInt(cidr);
        }
      } else {
        ip = ipCidr;
        cidr = 24;
      }

      if (cidr < 0 || cidr > 32) {
        return { success: false, error: "CIDR must be between 0 and 32" };
      }

      const ipParts = ip.split(".").map(Number);
      if (ipParts.some(isNaN) || ipParts.length !== 4) {
        return { success: false, error: "Invalid IP address format" };
      }

      const maskBits = Array(32).fill(0).fill(1, 0, cidr);
      const maskOctets = [
        parseInt(maskBits.slice(0, 8).join(""), 2),
        parseInt(maskBits.slice(8, 16).join(""), 2),
        parseInt(maskBits.slice(16, 24).join(""), 2),
        parseInt(maskBits.slice(24, 32).join(""), 2),
      ];

      const networkParts = ipParts.map((part, i) => part & maskOctets[i]);
      const broadcastParts = networkParts.map(
        (part, i) => part | (~maskOctets[i] & 255),
      );

      const networkAddr = networkParts.join(".");
      const broadcastAddr = broadcastParts.join(".");
      const subnetMask = maskOctets.join(".");
      const wildcardMask = broadcastParts
        .map((_, i) => ~maskOctets[i] & 255)
        .join(".");

      const totalHosts = Math.pow(2, 32 - cidr);
      const usableHosts = totalHosts - 2;

      const firstUsable =
        totalHosts >= 2
          ? networkParts
              .map((part, i) => {
                if (i === 3) return part + 1;
                return part;
              })
              .join(".")
          : "N/A";

      const lastUsable =
        totalHosts >= 2
          ? broadcastParts
              .map((part, i) => {
                if (i === 3) return part - 1;
                return part;
              })
              .join(".")
          : "N/A";

      // IP Class detection
      const firstOctet = ipParts[0];
      let ipClass = "Unknown";
      if (firstOctet >= 1 && firstOctet <= 126) ipClass = "A";
      else if (firstOctet >= 128 && firstOctet <= 191) ipClass = "B";
      else if (firstOctet >= 192 && firstOctet <= 223) ipClass = "C";
      else if (firstOctet >= 224 && firstOctet <= 239) ipClass = "D";
      else if (firstOctet >= 240 && firstOctet <= 255) ipClass = "E";

      // Private IP detection
      const isPrivate =
        ipParts[0] === 10 ||
        (ipParts[0] === 172 && ipParts[1] >= 16 && ipParts[1] <= 31) ||
        (ipParts[0] === 192 && ipParts[1] === 168);

      return {
        success: true,
        data: {
          network_address: networkAddr,
          broadcast_address: broadcastAddr,
          cidr: cidr,
          subnet_mask: subnetMask,
          wildcard_mask: wildcardMask,
          total_hosts: totalHosts,
          usable_hosts: usableHosts,
          first_usable: firstUsable,
          last_usable: lastUsable,
          ip_class: ipClass,
          is_private: isPrivate,
          network_binary: this.ipToBinary(networkAddr),
          mask_binary: this.ipToBinary(subnetMask),
          ip_range: `${firstUsable} - ${lastUsable}`,
        },
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static splitNetwork(ipCidr, numSubnets) {
    const result = this.calculate(ipCidr);
    if (!result.success) return result;

    const cidr = result.data.cidr;
    const newCidr = cidr + Math.ceil(Math.log2(numSubnets));

    if (newCidr > 32) {
      return {
        success: false,
        error: "Too many subnets requested. Maximum subnets reached.",
      };
    }

    const networkParts = result.data.network_address.split(".").map(Number);
    const increment = Math.pow(2, 32 - newCidr);
    const subnets = [];

    for (let i = 0; i < numSubnets; i++) {
      const subnetNum = i * increment;
      const subnetParts = [...networkParts];
      let remaining = subnetNum;
      for (let j = 3; j >= 0 && remaining > 0; j--) {
        const add = Math.min(remaining, 255 - subnetParts[j]);
        subnetParts[j] += add;
        remaining -= add;
        if (subnetParts[j] > 255) {
          subnetParts[j] -= 256;
          if (j > 0) subnetParts[j - 1]++;
        }
      }

      const subnetAddr = subnetParts.join(".");
      const subnetCalc = this.calculate(`${subnetAddr}/${newCidr}`);

      if (subnetCalc.success) {
        subnets.push({
          subnet_id: i + 1,
          network: subnetAddr,
          cidr: `/${newCidr}`,
          usable_hosts: subnetCalc.data.usable_hosts,
          first_usable: subnetCalc.data.first_usable,
          last_usable: subnetCalc.data.last_usable,
        });
      }
    }

    return { success: true, data: subnets };
  }

  static vlsm(hostsList, baseNetwork) {
    const sortedHosts = [...hostsList].sort((a, b) => b - a);
    const allocations = [];
    let currentNetwork = baseNetwork;

    for (let hosts of sortedHosts) {
      const requiredSize = hosts + 2;
      const hostBits = Math.ceil(Math.log2(requiredSize));
      const cidr = 32 - hostBits;

      if (cidr > 30) {
        return {
          success: false,
          error: `Cannot allocate for ${hosts} hosts - requires /${cidr} which is too small`,
        };
      }

      const subnetCalc = this.calculate(
        `${currentNetwork.split("/")[0]}/${cidr}`,
      );
      if (!subnetCalc.success) {
        return { success: false, error: `Cannot allocate for ${hosts} hosts` };
      }

      allocations.push({
        required_hosts: hosts,
        allocated_cidr: `/${cidr}`,
        network: subnetCalc.data.network_address,
        usable_hosts: subnetCalc.data.usable_hosts,
        first_usable: subnetCalc.data.first_usable,
        last_usable: subnetCalc.data.last_usable,
      });

      // Move to next network
      const nextIp = this.incrementIP(subnetCalc.data.broadcast_address, 1);
      currentNetwork = `${nextIp}/${cidr}`;
    }

    return { success: true, data: allocations };
  }

  static incrementIP(ip, increment) {
    const parts = ip.split(".").map(Number);
    let carry = increment;
    for (let i = 3; i >= 0 && carry > 0; i--) {
      parts[i] += carry;
      carry = Math.floor(parts[i] / 256);
      parts[i] %= 256;
    }
    return parts.join(".");
  }
}

// Global variables
let currentCalculation = null;

function calculateSubnet() {
  const ipInput = document.getElementById("ipInput").value.trim();

  if (!ipInput) {
    showNotification("Please enter an IP address with CIDR", "error");
    return;
  }

  const result = IPSubnetCalculator.calculate(ipInput);

  if (result.success) {
    currentCalculation = result.data;
    displayResults(result.data);
    document.getElementById("results").classList.remove("hidden");
    showNotification("Calculation completed successfully", "success");
  } else {
    showNotification(`Error: ${result.error}`, "error");
  }
}

function displayResults(data) {
  document.getElementById("networkAddr").textContent = data.network_address;
  document.getElementById("broadcastAddr").textContent = data.broadcast_address;
  document.getElementById("cidr").textContent = `/${data.cidr}`;
  document.getElementById("subnetMask").textContent = data.subnet_mask;
  document.getElementById("wildcardMask").textContent = data.wildcard_mask;
  document.getElementById("ipClass").textContent = data.ip_class;
  document.getElementById("totalHosts").textContent =
    data.total_hosts.toLocaleString();
  document.getElementById("usableHosts").textContent =
    data.usable_hosts.toLocaleString();
  document.getElementById("firstUsable").textContent = data.first_usable;
  document.getElementById("lastUsable").textContent = data.last_usable;
  document.getElementById("ipBinary").textContent = data.network_binary;
  document.getElementById("maskBinary").textContent = data.mask_binary;

  const isPrivateElem = document.getElementById("isPrivate");
  if (data.is_private) {
    isPrivateElem.innerHTML =
      '<span class="badge badge-private"><i class="fas fa-lock mr-1"></i>Private</span>';
  } else {
    isPrivateElem.innerHTML =
      '<span class="badge badge-public"><i class="fas fa-globe mr-1"></i>Public</span>';
  }
}

function splitSubnets() {
  const ipInput = document.getElementById("ipInput").value.trim();
  const numSubnets = document.getElementById("numSubnets").value;

  if (!ipInput) {
    showNotification("Please calculate a network first", "error");
    return;
  }

  if (!numSubnets || numSubnets < 2) {
    showNotification(
      "Please enter a valid number of subnets (minimum 2)",
      "error",
    );
    return;
  }

  const result = IPSubnetCalculator.splitNetwork(ipInput, parseInt(numSubnets));

  if (result.success) {
    displaySubnets(result.data);
    showNotification(
      `Network split into ${result.data.length} subnets`,
      "success",
    );
  } else {
    showNotification(`Error: ${result.error}`, "error");
  }
}

function displaySubnets(subnets) {
  const tableBody = document.getElementById("subnetTable");
  tableBody.innerHTML = "";

  subnets.forEach((subnet) => {
    const row = tableBody.insertRow();
    row.innerHTML = `
            <td class="px-4 py-3 font-mono font-semibold text-blue-600">${subnet.subnet_id}</td>
            <td class="px-4 py-3 font-mono">${subnet.network}</td>
            <td class="px-4 py-3 font-mono text-green-600">${subnet.cidr}</td>
            <td class="px-4 py-3">${subnet.usable_hosts.toLocaleString()}</td>
            <td class="px-4 py-3 font-mono text-sm text-slate-500">${subnet.first_usable} → ${subnet.last_usable}</td>
        `;
  });

  document.getElementById("subnetResults").classList.remove("hidden");
}

function calculateVLSM() {
  const ipInput = document.getElementById("ipInput").value.trim();
  const hostsInput = document.getElementById("hostRequirements").value;

  if (!ipInput) {
    showNotification("Please calculate a network first", "error");
    return;
  }

  if (!hostsInput) {
    showNotification("Please enter host requirements", "error");
    return;
  }

  const hosts = hostsInput
    .split(",")
    .map((h) => parseInt(h.trim()))
    .filter((h) => !isNaN(h) && h > 0);

  if (hosts.length === 0) {
    showNotification(
      "Please enter valid host numbers (positive integers)",
      "error",
    );
    return;
  }

  const result = IPSubnetCalculator.vlsm(hosts, ipInput);

  if (result.success) {
    displayVLSM(result.data);
    showNotification("VLSM calculation completed", "success");
  } else {
    showNotification(`Error: ${result.error}`, "error");
  }
}

function displayVLSM(allocations) {
  const tableBody = document.getElementById("vlsmTable");
  tableBody.innerHTML = "";

  allocations.forEach((alloc) => {
    const row = tableBody.insertRow();
    row.innerHTML = `
            <td class="px-4 py-3 font-semibold text-purple-600">${alloc.required_hosts}</td>
            <td class="px-4 py-3 font-mono text-green-600">${alloc.allocated_cidr}</td>
            <td class="px-4 py-3 font-mono">${alloc.network}</td>
            <td class="px-4 py-3">${alloc.usable_hosts.toLocaleString()}</td>
            <td class="px-4 py-3 font-mono text-sm text-slate-500">${alloc.first_usable} → ${alloc.last_usable}</td>
        `;
  });

  document.getElementById("vlsmResults").classList.remove("hidden");
}

function showTab(tabName) {
  const subnettingTab = document.getElementById("subnettingTab");
  const vlsmTab = document.getElementById("vlsmTab");
  const subnettingBtn = document.getElementById("tabSubnettingBtn");
  const vlsmBtn = document.getElementById("tabVlsmBtn");

  if (tabName === "subnetting") {
    subnettingTab.classList.remove("hidden");
    vlsmTab.classList.add("hidden");
    subnettingBtn.classList.remove("tab-inactive");
    subnettingBtn.classList.add("tab-active");
    vlsmBtn.classList.remove("tab-active");
    vlsmBtn.classList.add("tab-inactive");
  } else {
    subnettingTab.classList.add("hidden");
    vlsmTab.classList.remove("hidden");
    subnettingBtn.classList.remove("tab-active");
    subnettingBtn.classList.add("tab-inactive");
    vlsmBtn.classList.remove("tab-inactive");
    vlsmBtn.classList.add("tab-active");
  }
}

function clearForm() {
  document.getElementById("ipInput").value = "";
  document.getElementById("numSubnets").value = "";
  document.getElementById("hostRequirements").value = "";
  document.getElementById("results").classList.add("hidden");
  document.getElementById("subnetResults").classList.add("hidden");
  document.getElementById("vlsmResults").classList.add("hidden");
  currentCalculation = null;
  showNotification("Form cleared", "info");
}

function showNotification(message, type) {
  const notification = document.createElement("div");
  notification.className = "notification";

  let borderColor = "#3b82f6";
  let icon = "fa-info-circle";
  let textColor = "#1e293b";

  if (type === "success") {
    borderColor = "#10b981";
    icon = "fa-check-circle";
  } else if (type === "error") {
    borderColor = "#ef4444";
    icon = "fa-exclamation-circle";
  } else if (type === "info") {
    borderColor = "#3b82f6";
    icon = "fa-info-circle";
  }

  notification.style.borderLeftColor = borderColor;
  notification.innerHTML = `<i class="fas ${icon}" style="color: ${borderColor}; margin-right: 12px;"></i><span>${message}</span>`;

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.animation = "slideOut 0.3s ease-out";
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Enter key support
document.getElementById("ipInput").addEventListener("keypress", function (e) {
  if (e.key === "Enter") {
    calculateSubnet();
  }
});

// Input validation for number field
document.getElementById("numSubnets").addEventListener("input", function (e) {
  let value = parseInt(e.target.value);
  if (value < 2) e.target.value = 2;
  if (value > 256) e.target.value = 256;
});
