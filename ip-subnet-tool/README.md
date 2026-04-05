# IP Subnet Calculator 🔧

A professional, enterprise-grade IP subnet calculator tool for network engineers, IT professionals, and students. Calculate network ranges, subnet masks, broadcast addresses, and perform VLSM calculations instantly.

## 🌟 Features

### Core Features

- **Instant IP Calculations** - Network ID, Broadcast, Usable Hosts
- **CIDR Support** - Works with /8 to /32 notations
- **Subnet Mask Conversion** - CIDR ↔ Dotted Decimal
- **IP Class Detection** - Class A, B, C, D, E
- **Private/Public IP Detection**
- **Binary Representation** - See IPs in binary format

### Advanced Features

- **Subnetting** - Split networks into multiple subnets
- **VLSM Calculator** - Variable Length Subnet Mask allocation
- **Host Requirements** - Enter required hosts, get optimal CIDR
- **IP Range Calculator** - First and last usable IPs
- **Wildcard Mask** - Inverse subnet mask

## 🚀 Live Demo

[View Live Demo](https://yourusername.github.io/ip-subnet-calculator)

## 📸 Screenshots

![IP Subnet Calculator Screenshot](screenshot.png)

## 💻 Tech Stack

- **HTML5** - Semantic structure
- **Tailwind CSS** - Professional styling
- **Vanilla JavaScript** - Pure JS, no dependencies
- **Font Awesome** - Icons

## 🛠️ Installation

### Local Development

1. Clone the repository:

```bash
git clone https://github.com/yourusername/ip-subnet-calculator.git
cd ip-subnet-calculator
```

2. Open index.html in your browser or use live server:

# Using Python

python -m http.server 8000

# Using VS Code Live Server

Right-click index.html → Open with Live Server

No Installation Required!
Just open index.html in any modern browser - it works offline!

📖 Usage Examples
Basic Calculation
text
Input: 192.168.1.0/24
Output:

- Network: 192.168.1.0
- Broadcast: 192.168.1.255
- Usable Hosts: 254
- Range: 192.168.1.1 - 192.168.1.254
  Subnetting Example
  text
  Network: 192.168.1.0/24
  Split into: 4 subnets
  Results:
- Subnet 1: 192.168.1.0/26 (62 hosts)
- Subnet 2: 192.168.1.64/26 (62 hosts)
- Subnet 3: 192.168.1.128/26 (62 hosts)
- Subnet 4: 192.168.1.192/26 (62 hosts)
  VLSM Example
  text
  Base Network: 192.168.1.0/24
  Host Requirements: 50, 30, 10, 5
  Allocation:
- /26 for 50 hosts (192.168.1.0/26)
- /27 for 30 hosts (192.168.1.64/27)
- /28 for 10 hosts (192.168.1.96/28)
- /29 for 5 hosts (192.168.1.112/29)

🎯 Features in Detail

Feature Description
Network Address Calculates the network ID
Broadcast Address Finds broadcast IP
Usable Hosts Total usable IP addresses
CIDR to Mask Converts CIDR to dotted decimal
Wildcard Mask Inverse of subnet mask
Binary View Shows IP in binary format
Subnet Splitting Divide networks equally
VLSM Optimized subnet allocation

🌐 Browser Support
Chrome (latest)
Firefox (latest)
Safari (latest)
Edge (latest)
Opera (latest)

📱 Responsive Design
Desktop optimized

Tablet friendly
Mobile responsive
Touch-friendly buttons

🤝 Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

Fork the project

Create your feature branch (git checkout -b feature/AmazingFeature)
Commit your changes (git commit -m 'Add some AmazingFeature')
Push to the branch (git push origin feature/AmazingFeature)
Open a Pull Request

📝 License
MIT License - feel free to use for personal or commercial projects.

👨‍💻 Author
Tanmay Karle
GitHub: https://github.com/tanmaykarle05-boop
LinkedIn: www.linkedin.com/in/tanmay-karle

🙏 Acknowledgments
Icons by Font Awesome

Styling by Tailwind CSS

📧 Contact
For questions or feedback, please open an issue on GitHub.
